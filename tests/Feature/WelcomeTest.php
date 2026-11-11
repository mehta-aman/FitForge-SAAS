<?php

use Inertia\Testing\AssertableInertia as Assert;

test('public landing page is accessible and loads welcome inertia component', function () {
    $response = $this->get('/');

    $response->assertStatus(200);
    $response->assertInertia(fn (Assert $page) => $page
        ->component('welcome')
    );
});
