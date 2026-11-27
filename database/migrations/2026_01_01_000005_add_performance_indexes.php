<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('exam_results', function (Blueprint $table): void {
            $table->index(
                ['exam_package_id', 'is_passed', 'total_score', 'tkp_score', 'tiu_score', 'twk_score', 'duration_used_seconds'],
                'exam_results_bkn_ranking_idx',
            );
        });

        Schema::table('exam_sessions', function (Blueprint $table): void {
            $table->index(['student_id', 'status', 'ends_at'], 'exam_sessions_student_active_idx');
        });

        Schema::table('quiz_attempts', function (Blueprint $table): void {
            $table->index(['student_id', 'quiz_id', 'status'], 'quiz_attempts_student_quiz_status_idx');
        });

        Schema::table('announcements', function (Blueprint $table): void {
            $table->index(['target_role', 'is_pinned', 'published_at'], 'announcements_target_pinned_pub_idx');
        });
    }

    public function down(): void
    {
        Schema::table('exam_results', function (Blueprint $table): void {
            $table->dropIndex('exam_results_bkn_ranking_idx');
        });

        Schema::table('exam_sessions', function (Blueprint $table): void {
            $table->dropIndex('exam_sessions_student_active_idx');
        });

        Schema::table('quiz_attempts', function (Blueprint $table): void {
            $table->dropIndex('quiz_attempts_student_quiz_status_idx');
        });

        Schema::table('announcements', function (Blueprint $table): void {
            $table->dropIndex('announcements_target_pinned_pub_idx');
        });
    }
};
