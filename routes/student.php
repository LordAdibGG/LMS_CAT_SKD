<?php

use App\Http\Controllers\Student\AssignmentController;
use App\Http\Controllers\Student\CatCatalogController;
use App\Http\Controllers\Student\CatExamController;
use App\Http\Controllers\Student\CatResultController;
use App\Http\Controllers\Student\DashboardController;
use App\Http\Controllers\Student\LibraryController;
use App\Http\Controllers\Student\MaterialController;
use App\Http\Controllers\Student\ProfileController;
use App\Http\Controllers\Student\QuizController;
use Illuminate\Support\Facades\Route;

Route::get('/dashboard', DashboardController::class)->name('dashboard');

// Katalog & Detail Materi + Progress Tracking
Route::get('/materials', [MaterialController::class, 'index'])->name('materials.index');
Route::get('/materials/{material}', [MaterialController::class, 'show'])->name('materials.show');
Route::post('/materials/{material}/complete', [MaterialController::class, 'markComplete'])->name('materials.complete');

// Perpustakaan Video & Modul PDF
Route::get('/library', [LibraryController::class, 'index'])->name('library.index');
Route::get('/modules/{module}/download', [LibraryController::class, 'downloadModule'])->name('modules.download');

// Tugas & Pengumpulan
Route::get('/assignments', [AssignmentController::class, 'index'])->name('assignments.index');
Route::get('/assignments/{assignment}', [AssignmentController::class, 'show'])->name('assignments.show');
Route::post('/assignments/{assignment}/submit', [AssignmentController::class, 'submit'])->name('assignments.submit');
Route::get('/assignments/{assignment}/attachment', [AssignmentController::class, 'downloadAttachment'])->name('assignments.attachment');

// Kuis & Latihan Soal LMS
Route::get('/quizzes', [QuizController::class, 'index'])->name('quizzes.index');
Route::post('/quizzes/{quiz}/start', [QuizController::class, 'start'])->name('quizzes.start');
Route::get('/quizzes/{quiz}/attempts/{attempt}', [QuizController::class, 'take'])->name('quizzes.take');
Route::post('/quizzes/{quiz}/attempts/{attempt}/submit', [QuizController::class, 'submit'])->name('quizzes.submit');
Route::get('/quizzes/{quiz}/attempts/{attempt}/result', [QuizController::class, 'result'])->name('quizzes.result');

// Mesin Ujian CAT CPNS Online
Route::get('/cat', [CatCatalogController::class, 'index'])->name('cat.index');
Route::get('/cat/packages/{examPackage}/instructions', [CatCatalogController::class, 'instructions'])->name('cat.instructions');
Route::post('/cat/packages/{examPackage}/start', [CatExamController::class, 'start'])
    ->middleware('throttle:20,1')
    ->name('cat.start');
Route::get('/cat/sessions/{examSession}', [CatExamController::class, 'take'])->name('cat.exam');
Route::post('/cat/sessions/{examSession}/answer', [CatExamController::class, 'saveAnswer'])
    ->middleware('throttle:180,1')
    ->name('cat.answer');
Route::get('/cat/sessions/{examSession}/sync', [CatExamController::class, 'syncTime'])->name('cat.sync');
Route::post('/cat/sessions/{examSession}/submit', [CatExamController::class, 'submit'])->name('cat.submit');
Route::get('/cat/sessions/{examSession}/result', [CatResultController::class, 'show'])->name('cat.result');
Route::get('/cat/history', [CatResultController::class, 'history'])->name('cat.history');
Route::get('/cat/ranking', [CatResultController::class, 'ranking'])->name('cat.ranking');

// Profil Pribadi & Kata Sandi
Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
Route::put('/profile', [ProfileController::class, 'update'])->name('profile.update');
Route::put('/profile/password', [ProfileController::class, 'updatePassword'])->name('profile.password');
