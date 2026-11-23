<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use App\Models\Assignment;
use App\Models\AssignmentSubmission;
use App\Models\LearningMaterial;
use App\Models\LearningProgress;
use App\Models\QuizAttempt;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class StudentProgressController extends Controller
{
    public function index(Request $request): Response
    {
        $teacher = $request->user();
        $search = trim((string) $request->query('search', ''));

        $teacherMaterialIds = LearningMaterial::query()
            ->where('teacher_id', $teacher->id)
            ->where('status', 'published')
            ->pluck('id');

        $teacherAssignmentIds = Assignment::query()
            ->where('teacher_id', $teacher->id)
            ->pluck('id');

        $studentsQuery = $teacher->assignedStudents()
            ->with('profile:id,user_id,phone,target_instansi')
            ->orderBy('name');

        if ($search !== '') {
            $studentsQuery->where(function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $students = $studentsQuery->get();
        $studentIds = $students->pluck('id');

        $progressByStudent = LearningProgress::query()
            ->whereIn('student_id', $studentIds)
            ->whereIn('material_id', $teacherMaterialIds)
            ->get()
            ->groupBy('student_id');

        $submissionsByStudent = AssignmentSubmission::query()
            ->whereIn('student_id', $studentIds)
            ->whereIn('assignment_id', $teacherAssignmentIds)
            ->get()
            ->groupBy('student_id');

        $quizAttemptsByStudent = QuizAttempt::query()
            ->whereIn('student_id', $studentIds)
            ->whereHas('quiz', fn ($q) => $q->where('teacher_id', $teacher->id))
            ->where('status', 'submitted')
            ->get()
            ->groupBy('student_id');

        $totalMaterials = $teacherMaterialIds->count();
        $totalAssignments = $teacherAssignmentIds->count();

        $rows = $students->map(function (User $student) use (
            $progressByStudent,
            $submissionsByStudent,
            $quizAttemptsByStudent,
            $totalMaterials,
            $totalAssignments,
        ): array {
            $prog = $progressByStudent->get($student->id, collect());
            $completed = $prog->where('status', 'completed')->count();
            $subs = $submissionsByStudent->get($student->id, collect());
            $gradedSubs = $subs->whereNotNull('score');
            $quizzes = $quizAttemptsByStudent->get($student->id, collect());

            return [
                'id' => $student->id,
                'name' => $student->name,
                'email' => $student->email,
                'phone' => $student->profile?->phone ?? '-',
                'target_instansi' => $student->profile?->target_instansi ?? '-',
                'completed_materials' => $completed,
                'total_materials' => $totalMaterials,
                'progress_percent' => $totalMaterials > 0 ? (int) round(($completed / $totalMaterials) * 100) : 0,
                'submissions_count' => $subs->count(),
                'total_assignments' => $totalAssignments,
                'avg_assignment_score' => $gradedSubs->isNotEmpty() ? round((float) $gradedSubs->avg('score'), 1) : null,
                'quiz_attempts_count' => $quizzes->count(),
                'avg_quiz_score' => $quizzes->isNotEmpty() ? round((float) $quizzes->avg('score'), 1) : null,
                'last_login_at' => $student->last_login_at?->format('d M Y, H:i') ?? 'Belum login',
            ];
        })->values();

        return Inertia::render('Teacher/Students/Index', [
            'students' => $rows,
            'summary' => [
                'totalStudents' => $rows->count(),
                'avgProgress' => $rows->isNotEmpty() ? (int) round((float) $rows->avg('progress_percent')) : 0,
                'totalMaterials' => $totalMaterials,
                'totalAssignments' => $totalAssignments,
            ],
            'filters' => ['search' => $search],
        ]);
    }
}
