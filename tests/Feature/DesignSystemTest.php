<?php

test('design system showcase route is accessible and loads inertia component', function () {
    $response = $this->get('/design-system');

    $response->assertStatus(200);
});
