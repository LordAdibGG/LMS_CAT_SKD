<?php

use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\AnnouncementController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\ExamPackageController;
use App\Http\Controllers\Admin\ExamScheduleController;
use App\Http\Controllers\Admin\MonitoringController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\Admin\ResultReportController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\UserController;
use Illuminate\Support\Facades\Route;

Route::get('/dashboard', DashboardController::class)->name('dashboard');

// Manajemen Pengguna, Guru & Siswa
Route::get('/users', [UserController::class, 'index'])->name('users.index');
Route::post('/users', [UserController::class, 'store'])->name('users.store');
Route::put('/users/{user}', [UserController::class, 'update'])->name('users.update');
Route::patch('/users/{user}/toggle-status', [UserController::class, 'toggleStatus'])->name('users.toggle-status');
Route::put('/users/{user}/students', [UserController::class, 'syncStudents'])->name('users.sync-students');
Route::delete('/users/{user}', [UserController::class, 'destroy'])->name('users.destroy');

// Kategori Pembelajaran & Kategori Soal CAT
Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');
Route::post('/categories/learning', [CategoryController::class, 'storeLearning'])->name('categories.learning.store');
Route::put('/categories/learning/{category}', [CategoryController::class, 'updateLearning'])->name('categories.learning.update');
Route::delete('/categories/learning/{category}', [CategoryController::class, 'destroyLearning'])->name('categories.learning.destroy');
Route::post('/categories/questions', [CategoryController::class, 'storeQuestionCategory'])->name('categories.questions.store');
Route::put('/categories/questions/{questionCategory}', [CategoryController::class, 'updateQuestionCategory'])->name('categories.questions.update');
Route::delete('/categories/questions/{questionCategory}', [CategoryController::class, 'destroyQuestionCategory'])->name('categories.questions.destroy');

// Bank Soal CAT Resmi
Route::get('/questions', [QuestionController::class, 'index'])->name('questions.index');
Route::post('/questions', [QuestionController::class, 'store'])->name('questions.store');
Route::put('/questions/{question}', [QuestionController::class, 'update'])->name('questions.update');
Route::patch('/questions/{question}/toggle-active', [QuestionController::class, 'toggleActive'])->name('questions.toggle-active');
Route::delete('/questions/{question}', [QuestionController::class, 'destroy'])->name('questions.destroy');

// Paket Ujian CAT
Route::get('/exam-packages', [ExamPackageController::class, 'index'])->name('exam-packages.index');
Route::post('/exam-packages', [ExamPackageController::class, 'store'])->name('exam-packages.store');
Route::put('/exam-packages/{examPackage}', [ExamPackageController::class, 'update'])->name('exam-packages.update');
Route::delete('/exam-packages/{examPackage}', [ExamPackageController::class, 'destroy'])->name('exam-packages.destroy');
Route::get('/exam-packages/{examPackage}/questions', [ExamPackageController::class, 'editQuestions'])->name('exam-packages.questions.edit');
Route::put('/exam-packages/{examPackage}/questions', [ExamPackageController::class, 'syncQuestions'])->name('exam-packages.questions.sync');
Route::post('/exam-packages/{examPackage}/autofill', [ExamPackageController::class, 'autoFillQuestions'])->name('exam-packages.autofill');

// Jadwal & Sesi Ujian
Route::get('/exam-schedules', [ExamScheduleController::class, 'index'])->name('exam-schedules.index');
Route::post('/exam-schedules', [ExamScheduleController::class, 'store'])->name('exam-schedules.store');
Route::put('/exam-schedules/{examSchedule}', [ExamScheduleController::class, 'update'])->name('exam-schedules.update');
Route::delete('/exam-schedules/{examSchedule}', [ExamScheduleController::class, 'destroy'])->name('exam-schedules.destroy');

// Monitoring Ujian Live
Route::get('/monitoring', [MonitoringController::class, 'index'])->name('monitoring.index');
Route::post('/monitoring/{examSession}/force-finish', [MonitoringController::class, 'forceFinish'])->name('monitoring.force-finish');

// Hasil, Ranking & Laporan CSV
Route::get('/results', [ResultReportController::class, 'index'])->name('results.index');
Route::get('/results/export', [ResultReportController::class, 'exportCsv'])->name('results.export');

// Pengumuman Platform
Route::get('/announcements', [AnnouncementController::class, 'index'])->name('announcements.index');
Route::post('/announcements', [AnnouncementController::class, 'store'])->name('announcements.store');
Route::put('/announcements/{announcement}', [AnnouncementController::class, 'update'])->name('announcements.update');
Route::delete('/announcements/{announcement}', [AnnouncementController::class, 'destroy'])->name('announcements.destroy');

// Audit Activity Logs
Route::get('/activity-logs', [ActivityLogController::class, 'index'])->name('activity-logs.index');

// Pengaturan Platform
Route::get('/settings', [SettingController::class, 'index'])->name('settings.index');
Route::put('/settings', [SettingController::class, 'update'])->name('settings.update');
