<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ExamPackage;
use App\Models\ExamResult;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ResultReportController extends Controller
{
    public function index(Request $request): Response
    {
        $packageId = $request->query('package_id');
        $status = (string) $request->query('status', 'all');
        $search = trim((string) $request->query('search', ''));

        $baseQuery = ExamResult::query()
            ->with([
                'student:id,name,email',
                'student.profile:id,user_id,target_instansi',
                'package:id,code,title,twk_passing_grade,tiu_passing_grade,tkp_passing_grade',
            ]);

        if ($packageId && is_numeric($packageId)) {
            $baseQuery->where('exam_package_id', (int) $packageId);
        }

        if ($status === 'passed') {
            $baseQuery->where('is_passed', true);
        } elseif ($status === 'failed') {
            $baseQuery->where('is_passed', false);
        }

        if ($search !== '') {
            $baseQuery->whereHas('student', function ($q) use ($search): void {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Urutan peringkat standar CPNS BKN: Lulus PG -> Total -> TKP -> TIU -> TWK -> Durasi tercepat
        $orderedQuery = (clone $baseQuery)
            ->orderByDesc('is_passed')
            ->orderByDesc('total_score')
            ->orderByDesc('tkp_score')
            ->orderByDesc('tiu_score')
            ->orderByDesc('twk_score')
            ->orderBy('duration_used_seconds');

        $page = max(1, (int) $request->query('page', 1));
        $perPage = 15;
        $offset = ($page - 1) * $perPage;

        $results = $orderedQuery
            ->paginate($perPage)
            ->withQueryString()
            ->through(function (ExamResult $r, int $idx) use ($offset): array {
                return [
                    'rank' => $offset + $idx + 1,
                    'id' => $r->id,
                    'studentName' => $r->student?->name ?? '-',
                    'studentEmail' => $r->student?->email ?? '-',
                    'targetInstansi' => $r->student?->profile?->target_instansi ?? '-',
                    'packageCode' => $r->package?->code ?? '-',
                    'packageTitle' => $r->package?->title ?? '-',
                    'twk' => $r->twk_score,
                    'tiu' => $r->tiu_score,
                    'tkp' => $r->tkp_score,
                    'total' => $r->total_score,
                    'twkPassed' => $r->twk_passed,
                    'tiuPassed' => $r->tiu_passed,
                    'tkpPassed' => $r->tkp_passed,
                    'isPassed' => $r->is_passed,
                    'durationMinutes' => (int) round($r->duration_used_seconds / 60),
                    'calculatedAt' => $r->calculated_at?->format('d M Y, H:i'),
                ];
            });

        $agg = (clone $baseQuery)
            ->selectRaw('COUNT(*) as total, SUM(CASE WHEN is_passed = 1 THEN 1 ELSE 0 END) as passed, ROUND(AVG(total_score), 1) as avg_total, MAX(total_score) as max_total')
            ->first();

        return Inertia::render('Admin/Results/Index', [
            'results' => $results,
            'packages' => ExamPackage::query()->orderBy('title')->get(['id', 'code', 'title']),
            'summary' => [
                'total' => (int) ($agg?->total ?? 0),
                'passed' => (int) ($agg?->passed ?? 0),
                'avgTotal' => (float) ($agg?->avg_total ?? 0),
                'maxTotal' => (int) ($agg?->max_total ?? 0),
            ],
            'filters' => [
                'package_id' => $packageId ? (string) $packageId : 'all',
                'status' => $status,
                'search' => $search,
            ],
        ]);
    }

    public function exportCsv(Request $request): StreamedResponse
    {
        $packageId = $request->query('package_id');
        $status = (string) $request->query('status', 'all');

        $query = ExamResult::query()
            ->with(['student:id,name,email', 'package:id,code,title'])
            ->orderByDesc('is_passed')
            ->orderByDesc('total_score')
            ->orderByDesc('tkp_score')
            ->orderByDesc('tiu_score')
            ->orderByDesc('twk_score')
            ->orderBy('duration_used_seconds');

        if ($packageId && is_numeric($packageId)) {
            $query->where('exam_package_id', (int) $packageId);
        }

        if ($status === 'passed') {
            $query->where('is_passed', true);
        } elseif ($status === 'failed') {
            $query->where('is_passed', false);
        }

        $filename = 'laporan-hasil-cat-abdipraja-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($query): void {
            $out = fopen('php://output', 'w');
            // UTF-8 BOM untuk kompatibilitas Microsoft Excel
            fwrite($out, "\xEF\xBB\xBF");

            fputcsv($out, [
                'Peringkat',
                'Nama Peserta',
                'Email',
                'Kode Paket',
                'Nama Paket',
                'TWK',
                'TIU',
                'TKP',
                'Total Skor',
                'Status Kelulusan',
                'Durasi (Menit)',
                'Tanggal Penilaian (WIB)',
            ]);

            $sanitize = static function (mixed $value): string {
                $str = (string) ($value ?? '-');
                if ($str !== '' && in_array($str[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
                    return "'".$str;
                }

                return $str;
            };

            $rank = 1;
            $query->chunk(250, function ($rows) use ($out, &$rank, $sanitize): void {
                foreach ($rows as $row) {
                    fputcsv($out, [
                        $rank++,
                        $sanitize($row->student?->name ?? '-'),
                        $sanitize($row->student?->email ?? '-'),
                        $sanitize($row->package?->code ?? '-'),
                        $sanitize($row->package?->title ?? '-'),
                        $row->twk_score,
                        $row->tiu_score,
                        $row->tkp_score,
                        $row->total_score,
                        $row->is_passed ? 'LULUS PASSING GRADE' : 'BELUM LULUS',
                        round($row->duration_used_seconds / 60, 1),
                        $row->calculated_at?->format('Y-m-d H:i:s'),
                    ]);
                }
            });

            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }
}
