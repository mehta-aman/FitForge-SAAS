<?php

namespace Tests\Feature;

use App\Models\Gym;
use App\Models\Package;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PackageManagementResilienceTest extends TestCase
{
    use RefreshDatabase;

    private function createGym(User $owner): Gym
    {
        return Gym::create([
            'owner_id' => $owner->id,
            'name' => 'Metro Fitness',
            'slug' => 'metro-fitness-' . uniqid(),
            'currency_symbol' => '₹',
            'status' => 'active',
        ]);
    }

    public function test_updating_existing_package_returns_inertia_friendly_redirect(): void
    {
        $owner = User::factory()->create(['role' => 'owner']);
        $gym = $this->createGym($owner);
        $owner->update(['gym_id' => $gym->id]);

        $package = Package::withoutTenant()->create([
            'gym_id' => $gym->id,
            'package_name' => 'Monthly Pass',
            'package_type' => 'monthly',
            'duration_days' => 30,
            'price' => 2000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($owner)
            ->withHeader('X-Inertia', 'true')
            ->put("/api/packages/{$package->id}", [
                'package_name' => 'Basic Monthly Pass Updated',
                'package_type' => 'monthly',
                'duration_days' => 30,
                'price' => 2500,
            ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('packages', [
            'id' => $package->id,
            'package_name' => 'Basic Monthly Pass Updated',
            'price' => 2500,
        ]);
    }

    public function test_updating_unseeded_template_package_creates_package_without_404_or_json(): void
    {
        $owner = User::factory()->create(['role' => 'owner']);
        $gym = $this->createGym($owner);
        $owner->update(['gym_id' => $gym->id]);

        // Attempting to update package ID 1 (which doesn't exist yet)
        $response = $this->actingAs($owner)
            ->withHeader('X-Inertia', 'true')
            ->put('/api/packages/1', [
                'package_name' => 'Basic Monthly Pass',
                'package_type' => 'monthly',
                'duration_days' => 30,
                'price' => 2500,
                'description' => 'Unlimited gym access.',
            ]);

        // Must NOT return raw JSON or 404
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('packages', [
            'gym_id' => $gym->id,
            'package_name' => 'Basic Monthly Pass',
            'price' => 2500,
        ]);
    }

    public function test_inertia_requests_never_receive_plain_json_on_missing_resource(): void
    {
        $owner = User::factory()->create(['role' => 'owner']);
        $gym = $this->createGym($owner);
        $owner->update(['gym_id' => $gym->id]);

        $response = $this->actingAs($owner)
            ->withHeader('X-Inertia', 'true')
            ->delete('/api/measurements/999999');

        $response->assertRedirect();
        $response->assertSessionHas('error');
    }
}
