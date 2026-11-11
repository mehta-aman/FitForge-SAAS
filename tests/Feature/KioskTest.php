<?php

use Inertia\Testing\AssertableInertia as Assert;

test('reception kiosk route is accessible and loads inertia component', function () {
    $response = $this->get('/kiosk');

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('kiosk')
    );
});
