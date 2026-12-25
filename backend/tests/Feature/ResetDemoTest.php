<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

/** The nightly reset works on a file of its own, never on the database of the other tests. */
class ResetDemoTest extends TestCase
{
    public function test_the_reset_empties_the_file(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'demo');
        config(['demo.enabled' => true]);
        config(['database.connections.sqlite.database' => $file]);
        DB::purge('sqlite');
        $this->artisan('migrate', ['--force' => true]);
        User::factory()->create();

        $this->artisan('app:reset-demo')->assertSuccessful();

        DB::purge('sqlite');
        $this->assertSame(0, User::count());
        $this->assertFalse(File::exists($file.'.next'));
        File::delete($file);
    }
}
