<?php

namespace Tests\Feature;

use App\Models\User;
use App\Weather\Budget;
use Illuminate\Support\Facades\Cache;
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
        Budget::restore(Budget::PLACES, 7);
        Cache::put('weather:1:1', 'old');

        $this->artisan('app:reset-demo')->assertSuccessful();

        DB::purge('sqlite');
        $this->assertSame(0, User::count());
        $this->assertSame([7, 0, null], [Budget::used(Budget::PLACES), Budget::used(Budget::WEATHER), Cache::get('weather:1:1')]);
        $this->assertFalse(File::exists($file.'.next'));
        File::delete($file);
    }
}
