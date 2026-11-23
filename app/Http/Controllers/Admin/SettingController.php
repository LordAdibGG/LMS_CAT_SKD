<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function index(): Response
    {
        $settings = Setting::query()->get()->mapWithKeys(fn (Setting $s) => [
            $s->key => $s->typedValue(),
        ]);

        return Inertia::render('Admin/Settings/Index', [
            'settings' => [
                'app_name' => (string) ($settings['app_name'] ?? 'AbdiPraja'),
                'app_tagline' => (string) ($settings['app_tagline'] ?? 'Platform Pembelajaran & Simulasi CAT CPNS Terpadu'),
                'institution_name' => (string) ($settings['institution_name'] ?? 'Lembaga Persiapan ASN AbdiPraja'),
                'support_email' => (string) ($settings['support_email'] ?? 'dukungan@abdipraja.id'),
                'default_duration_minutes' => (int) ($settings['default_duration_minutes'] ?? 100),
                'default_twk_count' => (int) ($settings['default_twk_count'] ?? 35),
                'default_tiu_count' => (int) ($settings['default_tiu_count'] ?? 35),
                'default_tkp_count' => (int) ($settings['default_tkp_count'] ?? 45),
                'default_twk_passing_grade' => (int) ($settings['default_twk_passing_grade'] ?? 65),
                'default_tiu_passing_grade' => (int) ($settings['default_tiu_passing_grade'] ?? 80),
                'default_tkp_passing_grade' => (int) ($settings['default_tkp_passing_grade'] ?? 166),
                'allow_student_registration' => (bool) ($settings['allow_student_registration'] ?? true),
                'default_show_ranking' => (bool) ($settings['default_show_ranking'] ?? true),
                'google_oauth_enabled' => (bool) ($settings['google_oauth_enabled'] ?? true),
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'app_name' => ['required', 'string', 'max:100'],
            'app_tagline' => ['required', 'string', 'max:200'],
            'institution_name' => ['required', 'string', 'max:150'],
            'support_email' => ['required', 'email', 'max:150'],
            'default_duration_minutes' => ['required', 'integer', 'min:10', 'max:300'],
            'default_twk_count' => ['required', 'integer', 'min:1', 'max:100'],
            'default_tiu_count' => ['required', 'integer', 'min:1', 'max:100'],
            'default_tkp_count' => ['required', 'integer', 'min:1', 'max:100'],
            'default_twk_passing_grade' => ['required', 'integer', 'min:0', 'max:500'],
            'default_tiu_passing_grade' => ['required', 'integer', 'min:0', 'max:500'],
            'default_tkp_passing_grade' => ['required', 'integer', 'min:0', 'max:500'],
            'allow_student_registration' => ['boolean'],
            'default_show_ranking' => ['boolean'],
            'google_oauth_enabled' => ['boolean'],
        ]);

        $schema = [
            'app_name' => ['general', 'string'],
            'app_tagline' => ['general', 'string'],
            'institution_name' => ['general', 'string'],
            'support_email' => ['general', 'string'],
            'default_duration_minutes' => ['exam', 'integer'],
            'default_twk_count' => ['exam', 'integer'],
            'default_tiu_count' => ['exam', 'integer'],
            'default_tkp_count' => ['exam', 'integer'],
            'default_twk_passing_grade' => ['exam', 'integer'],
            'default_tiu_passing_grade' => ['exam', 'integer'],
            'default_tkp_passing_grade' => ['exam', 'integer'],
            'allow_student_registration' => ['exam', 'boolean'],
            'default_show_ranking' => ['exam', 'boolean'],
            'google_oauth_enabled' => ['google', 'boolean'],
        ];

        foreach ($schema as $key => [$group, $type]) {
            $rawValue = $validated[$key] ?? false;
            $stored = $type === 'boolean' ? ($rawValue ? 'true' : 'false') : (string) $rawValue;

            Setting::query()->updateOrCreate(
                ['key' => $key],
                [
                    'group' => $group,
                    'value' => $stored,
                    'type' => $type,
                    'updated_by' => $request->user()->id,
                ]
            );
        }

        $this->activityLogger->log(
            action: 'admin.settings.updated',
            description: 'Admin memperbarui konfigurasi sistem & pengaturan standar ujian CAT.',
            request: $request,
        );

        return back()->with('success', 'Pengaturan platform berhasil disimpan.');
    }
}
