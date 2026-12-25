<?php

namespace Tests\Feature;

use App\Models\User;
use App\Weather\Budget;
use Illuminate\Cache\RateLimiter as Limiter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

/** The nightly reset works on a file of its own, never on the database of the other tests. */
class ResetDemoTest extends TestCase
{
    public function test_the_reset_empties_the_file(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'demo');
        $counters = tempnam(sys_get_temp_dir(), 'counters');
        config(['demo.enabled' => true]);
        config(['database.connections.counters.database' => $counters]);
        config(['cache.stores.counters.driver' => 'database', 'cache.stores.counters.connection' => 'counters']);
        Cache::purge('counters');
        $this->app->forgetInstance(Limiter::class);
        RateLimiter::clearResolvedInstances();
        config(['database.connections.sqlite.database' => $file]);
        DB::purge('sqlite');
        $this->artisan('migrate', ['--force' => true]);
        $this->artisan('app:reset-demo')->assertSuccessful();
        User::factory()->create();
        Budget::spend(Budget::PLACES, 7, '203.0.113.9');
        RateLimiter::hit('somebody', 86400);
        Cache::put('weather:1:1', 'old');
        Cache::store('counters')->put('expired', 1, 60);
        $this->travel(2)->minutes();
        $this->assertSame(1, DB::connection('counters')->table('counters')->where('key', 'like', '%expired')->count());

        $this->artisan('app:reset-demo')->assertSuccessful();

        DB::purge('sqlite');
        $this->assertSame(0, User::count());
        $this->assertSame([7, 7, 1, null], [Budget::used(Budget::PLACES), Budget::used(Budget::PLACES, '203.0.113.9'), RateLimiter::attempts('somebody'), Cache::get('weather:1:1')]);
        $this->assertFalse(File::exists($file.'.next'));
        $this->assertSame(0, DB::connection('counters')->table('counters')->where('key', 'like', '%expired')->count());
        File::delete([$file, $counters]);
    }
}
