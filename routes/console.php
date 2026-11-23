<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Penutupan otomatis sesi ujian CAT kedaluwarsa & sinkronisasi jadwal setiap menit (WIB)
Schedule::command('cat:close-expired-sessions')
    ->everyMinute()
    ->withoutOverlapping();
