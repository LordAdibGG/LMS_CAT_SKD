<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('question_categories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('parent_id')->nullable()->constrained('question_categories')->nullOnDelete();
            $table->string('code', 40)->unique();
            $table->enum('section_type', ['TWK', 'TIU', 'TKP']);
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->timestamps();

            $table->index('section_type');
        });

        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_category_id')->constrained('question_categories')->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->enum('section_type', ['TWK', 'TIU', 'TKP']);
            $table->longText('question_text');
            $table->string('image_path', 500)->nullable();
            $table->longText('explanation')->nullable();
            $table->enum('difficulty', ['easy', 'medium', 'hard'])->default('medium');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['section_type', 'is_active']);
            $table->index('question_category_id');
        });

        Schema::create('question_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_id')->constrained('questions')->cascadeOnDelete();
            $table->char('label', 1);
            $table->text('option_text');
            $table->boolean('is_correct')->default(false);
            $table->unsignedTinyInteger('score_weight')->default(0);
            $table->timestamps();

            $table->unique(['question_id', 'label']);
        });

        Schema::create('exam_packages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->string('code', 50)->unique();
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->longText('instructions')->nullable();
            $table->unsignedSmallInteger('duration_minutes')->default(100);
            $table->unsignedSmallInteger('twk_count')->default(35);
            $table->unsignedSmallInteger('tiu_count')->default(35);
            $table->unsignedSmallInteger('tkp_count')->default(45);
            $table->unsignedSmallInteger('twk_passing_grade')->default(65);
            $table->unsignedSmallInteger('tiu_passing_grade')->default(80);
            $table->unsignedSmallInteger('tkp_passing_grade')->default(166);
            $table->boolean('show_result_immediately')->default(true);
            $table->boolean('show_ranking')->default(true);
            $table->boolean('show_explanation')->default(false);
            $table->boolean('randomize_questions')->default(false);
            $table->enum('status', ['draft', 'published', 'archived'])->default('draft');
            $table->timestamps();
            $table->softDeletes();

            $table->index('status');
        });

        Schema::create('exam_package_questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_package_id')->constrained('exam_packages')->cascadeOnDelete();
            $table->foreignId('question_id')->constrained('questions')->cascadeOnDelete();
            $table->unsignedSmallInteger('question_order');
            $table->timestamps();

            $table->unique(['exam_package_id', 'question_id']);
            $table->index(['exam_package_id', 'question_order']);
        });

        Schema::create('exam_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_package_id')->constrained('exam_packages')->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->string('title', 200);
            $table->text('description')->nullable();
            $table->timestamp('start_at');
            $table->timestamp('end_at');
            $table->unsignedInteger('max_participants')->nullable();
            $table->enum('enrollment_type', ['open', 'assigned'])->default('open');
            $table->string('access_token', 32)->nullable();
            $table->string('meet_url', 500)->nullable();
            $table->enum('status', ['scheduled', 'ongoing', 'completed', 'cancelled'])->default('scheduled');
            $table->timestamps();

            $table->index(['status', 'start_at', 'end_at']);
        });

        Schema::create('exam_schedule_participants', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_schedule_id')->constrained('exam_schedules')->cascadeOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('enrolled_at')->useCurrent();
            $table->timestamps();

            $table->unique(['exam_schedule_id', 'student_id']);
        });

        Schema::create('exam_sessions', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('exam_schedule_id')->nullable()->constrained('exam_schedules')->nullOnDelete();
            $table->foreignId('exam_package_id')->constrained('exam_packages')->restrictOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->timestamp('started_at');
            $table->timestamp('ends_at');
            $table->timestamp('submitted_at')->nullable();
            $table->timestamp('last_heartbeat_at')->nullable();
            $table->enum('status', ['in_progress', 'submitted', 'auto_submitted', 'disqualified'])->default('in_progress');
            $table->json('question_order_map');
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamps();

            $table->index(['student_id', 'status']);
            $table->index(['exam_schedule_id', 'status']);
            $table->index(['exam_package_id', 'student_id']);
        });

        Schema::create('exam_answers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_session_id')->constrained('exam_sessions')->cascadeOnDelete();
            $table->foreignId('question_id')->constrained('questions')->restrictOnDelete();
            $table->foreignId('question_option_id')->nullable()->constrained('question_options')->nullOnDelete();
            $table->boolean('is_doubtful')->default(false);
            $table->timestamp('answered_at')->nullable();
            $table->timestamps();

            $table->unique(['exam_session_id', 'question_id']);
        });

        Schema::create('exam_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_session_id')->unique()->constrained('exam_sessions')->cascadeOnDelete();
            $table->foreignId('exam_package_id')->constrained('exam_packages')->restrictOnDelete();
            $table->foreignId('exam_schedule_id')->nullable()->constrained('exam_schedules')->nullOnDelete();
            $table->foreignId('student_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedSmallInteger('twk_score')->default(0);
            $table->unsignedSmallInteger('tiu_score')->default(0);
            $table->unsignedSmallInteger('tkp_score')->default(0);
            $table->unsignedSmallInteger('total_score')->default(0);
            $table->boolean('twk_passed')->default(false);
            $table->boolean('tiu_passed')->default(false);
            $table->boolean('tkp_passed')->default(false);
            $table->boolean('is_passed')->default(false);
            $table->unsignedSmallInteger('answered_count')->default(0);
            $table->unsignedSmallInteger('unanswered_count')->default(0);
            $table->unsignedInteger('duration_used_seconds')->default(0);
            $table->timestamp('calculated_at')->useCurrent();
            $table->timestamps();

            $table->index(['exam_package_id', 'is_passed', 'total_score'], 'exam_results_ranking_idx');
            $table->index(['student_id', 'calculated_at']);
        });

        Schema::create('exam_result_details', function (Blueprint $table) {
            $table->id();
            $table->foreignId('exam_result_id')->constrained('exam_results')->cascadeOnDelete();
            $table->enum('section_type', ['TWK', 'TIU', 'TKP']);
            $table->unsignedSmallInteger('total_questions')->default(0);
            $table->unsignedSmallInteger('answered_questions')->default(0);
            $table->unsignedSmallInteger('correct_answers')->nullable();
            $table->unsignedSmallInteger('score')->default(0);
            $table->unsignedSmallInteger('max_score')->default(0);
            $table->unsignedSmallInteger('passing_grade')->default(0);
            $table->boolean('is_passed')->default(false);
            $table->timestamps();

            $table->unique(['exam_result_id', 'section_type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('exam_result_details');
        Schema::dropIfExists('exam_results');
        Schema::dropIfExists('exam_answers');
        Schema::dropIfExists('exam_sessions');
        Schema::dropIfExists('exam_schedule_participants');
        Schema::dropIfExists('exam_schedules');
        Schema::dropIfExists('exam_package_questions');
        Schema::dropIfExists('exam_packages');
        Schema::dropIfExists('question_options');
        Schema::dropIfExists('questions');
        Schema::dropIfExists('question_categories');
    }
};
