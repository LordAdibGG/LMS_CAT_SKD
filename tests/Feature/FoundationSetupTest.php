<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FoundationSetupTest extends TestCase
{
    use RefreshDatabase;

    public function test_landing_page_renders_inertia_welcome_with_system_and_exam_blueprint(): void
    {
        $response = $this->get('/');

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Welcome')
                ->where('app.name', 'AbdiPraja')
                ->where('app.timezone', 'Asia/Jakarta')
                ->where('system.dbDriver', 'mysql')
                ->where('system.dbConnected', true)
                ->has('examBlueprint', 3)
                ->where('examBlueprint.0.code', 'TWK')
                ->where('examBlueprint.0.questionCount', 35)
                ->where('examBlueprint.1.code', 'TIU')
                ->where('examBlueprint.1.questionCount', 35)
                ->where('examBlueprint.2.code', 'TKP')
                ->where('examBlueprint.2.questionCount', 45)
            );
    }

    public function test_application_uses_asia_jakarta_timezone_and_mysql_connection(): void
    {
        $this->assertSame('Asia/Jakarta', config('app.timezone'));
        $this->assertSame('mysql', DB::getDefaultConnection());
        $this->assertNotEmpty(DB::select('SELECT 1 AS ok'));
    }

    public function test_health_endpoint_is_accessible(): void
    {
        $this->get('/up')->assertOk();
    }
}
