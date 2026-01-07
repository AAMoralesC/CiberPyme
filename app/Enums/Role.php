<?php
namespace App\Enums;

enum Role: string
{
    case ADMIN = 'administrador';
    case CLIENTE       = 'cliente';
}