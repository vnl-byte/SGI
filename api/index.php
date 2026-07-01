<?php

error_reporting(E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);
// timezone para São Paulo América
date_default_timezone_set('America/Sao_Paulo');

ob_start();

require  __DIR__ . "/vendor/autoload.php";

// os headers abaixo são necessários para permitir o acesso a API por clientes externos ao domínio
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header('Access-Control-Allow-Credentials: true'); // Permitir credenciais

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

use CoffeeCode\Router\Router;
// localhost/acme-3am/api
$route = new Router(url("api"),":");

$route->namespace("Source\Controller");

$route->group("/users");
$route->post("/register","Users:register"); // Registrar usuário comum
$route->post("/login","Users:auth"); // login de usuário comum
$route->put("/update","Users:update"); // update de usuário comum
$route->post("/register-admin","Users:registerAdmin"); // Registrar usuário admin NÃO IMPLEMENTADO
$route->post("/login-admin","Users:authAdmin"); // login de usuário admin
// http://localhost/projeto/api/users/login-admin email & password
$route->put("/update-admin","Users:updateAdmin"); // update de usuário admin
$route->group(null);

// Início - Exercícios - Desafios
// Produtos
$route->group("/products");
$route->get("/list/{product_id}","Products:listById"); // select by id
$route->get("/list","Products:listAll"); // select all
$route->get("/list/paginator/{page}/{per_page}","Products:listPaginator"); // select all
$route->post("/","Products:insert"); // insert
// http://localhost/projeto/api/products category_id, name & price
$route->put("/{product_id}","Products:update"); // update
// http://localhost/projeto/api/products/61 category_id, name & price
$route->delete("/{product_id}","Products:delete"); // update
$route->group(null);
// Categorias de produtos
$route->group("/products-categories");
$route->get("/list/{category_id}","ProductsCategories:listById");
$route->get("/list","ProductsCategories:listAll");
$route->post("/","ProductsCategories:insert");
$route->put("/{category_id}","ProductsCategories:update");
$route->delete("/{category_id}","ProductsCategories:delete");
$route->group(null);
// FAQs
$route->group("/faqs");
$route->get("/list/{faq_id}","Faqs:listById");
$route->get("/list","Faqs:listAll");
$route->post("/","Faqs:insert");
$route->put("/{faq_id}","Faqs:update");
$route->delete("/{faq_id}","Faqs:delete");
$route->group(null);
// Categorias de FAQs
$route->group("/faqs-categories");
$route->get("/list/{category_id}","FaqsCategories:listById");
$route->get("/list","FaqsCategories:listAll");
$route->post("/","FaqsCategories:insert");
$route->put("/{category_id}","FaqsCategories:update");
$route->delete("/{category_id}","FaqsCategories:delete");
$route->group(null);
// Fim - Exercícios - Desafios


$route->dispatch();

/** ERROR REDIRECT */
if ($route->error()) {
    header('Content-Type: application/json; charset=UTF-8');
    //http_response_code(404);

    echo json_encode([
        "code" => 404,
        "status" => "not_found",
        "message" => "URL não encontrada"
    ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

}

ob_end_flush();