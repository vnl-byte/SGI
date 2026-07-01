<?php

namespace Source\Controller;

use Source\Models\Product;

class Products extends Api
{
    public function listById(array $data): void
    {
        if (
            !isset($data["product_id"]) ||
            empty($data["product_id"]) ||
            !filter_var($data["product_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID do produto é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        $product = new Product();

        if (!$product->selectById((int)$data["product_id"])) {
            $this->call(
                404,
                "not_found",
                "Produto não encontrado",
                "error"
            )->back(null);
            return;
        }

        $response = [
            "id" => $product->getId(),
            "category_id" => $product->getCategoryId(),
            "name" => $product->getName(),
            "price" => $product->getPrice(),
            "active" => $product->getActive()
        ];

        $this->call(
            200,
            "success",
            "Produto encontrado",
            "success"
        )->back($response);
    }

    public function listAll(array $data): void
    {
        $products = new Product();

        $this->call(
            200,
            "success",
            "Lista de Produtos",
            "success"
        )->back($products->selectAll());
    }

    public function listPaginator(array $data): void
    {
        if (
            !isset($data["page"], $data["per_page"]) ||
            empty($data["page"]) ||
            empty($data["per_page"]) ||
            !filter_var($data["page"], FILTER_VALIDATE_INT) ||
            !filter_var($data["per_page"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "Os campos page e per_page são obrigatórios, devem ser números inteiros e maiores que zero",
                "error"
            )->back(null);
            return;
        }

        $products = new Product();

        $response = $products->selectPaginator(
            (int)$data["page"],
            (int)$data["per_page"],
            [],
            "id",
            "ASC"
        );

        $this->call(
            200,
            "success",
            "Lista de Produtos com Paginação",
            "success"
        )->back($response);
    }

    public function insert(array $data): void
    {
        if (!$this->authToken(1)) {
            $this->call(
                401,
                "unauthorized",
                "Usuário não está autenticado ou token inválido.",
                "error"
            )->back(null);
            return;
        }

        if (!$this->validate($data)) {
            $this->call(
                400,
                "bad_request",
                "Os campos category_id, name e price são obrigatórios",
                "error"
            )->back(null);
            return;
        }

        $product = new Product(
            null,
            (int)$data["category_id"],
            trim($data["name"]),
            (float)$data["price"]
        );

        if (!$product->insert()) {
            $this->call(
                500,
                "internal_server_error",
                $product->getErrorMessage(),
                "error"
            )->back(null);
            return;
        }

        $response = [
            "id" => $product->getId(),
            "category_id" => $product->getCategoryId(),
            "name" => $product->getName(),
            "price" => $product->getPrice(),
            "active" => $product->getActive()
        ];

        $this->call(
            201,
            "success",
            "Produto inserido com sucesso",
            "success"
        )->back($response);
    }

    public function update(array $data): void
{
    if (!$this->authToken(1)) {
        $this->call(
            401,
            "unauthorized",
            "Usuário não está autenticado ou token inválido.",
            "error"
        )->back(null);
        return;
    }

    if (
        !isset($data["product_id"]) ||
        empty($data["product_id"]) ||
        !filter_var($data["product_id"], FILTER_VALIDATE_INT)
    ) {
        $this->call(
            400,
            "bad_request",
            "ID do produto é obrigatório e deve ser um número inteiro",
            "error"
        )->back(null);
        return;
    }

    if (!$this->validate($data)) {
        $this->call(
            400,
            "bad_request",
            "Os campos category_id, name e price são obrigatórios",
            "error"
        )->back(null);
        return;
    }

    $productExists = new Product();

    if (!$productExists->selectById((int)$data["product_id"])) {
        $this->call(
            404,
            "not_found",
            "Produto não encontrado",
            "error"
        )->back(null);
        return;
    }

    $product = new Product(
        null,
        (int)$data["category_id"],
        trim($data["name"]),
        (float)$data["price"],
        $productExists->getActive()
    );

    if (!$product->updateById((int)$data["product_id"])) {
        $this->call(
            500,
            "internal_server_error",
            $product->getErrorMessage(),
            "error"
        )->back(null);
        return;
    }

    $updatedProduct = new Product();
    $updatedProduct->selectById((int)$data["product_id"]);

    $response = [
        "id" => $updatedProduct->getId(),
        "category_id" => $updatedProduct->getCategoryId(),
        "name" => $updatedProduct->getName(),
        "price" => $updatedProduct->getPrice(),
        "active" => $updatedProduct->getActive()
    ];
$this->call(
        200,
        "success",
        "Produto atualizado com sucesso",
        "success"
    )->back($response);
}

    public function delete(array $data): void
    {
        if (!$this->authToken(1)) {
            $this->call(
                401,
                "unauthorized",
                "Usuário não está autenticado ou token inválido.",
                "error"
            )->back(null);
            return;
        }

        if (
            !isset($data["product_id"]) ||
            empty($data["product_id"]) ||
            !filter_var($data["product_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID do produto é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        $product = new Product();

        if (!$product->softDeleteById((int)$data["product_id"])) {
            $this->call(
                404,
                "not_found",
                "Produto não encontrado ou já inativo",
                "error"
            )->back(null);
            return;
        }

        $this->call(
            200,
            "success",
            "Produto excluído com sucesso",
            "success"
        )->back(null);
    }

    private function validate(array $data): bool
    {
        if (
            !isset($data["category_id"], $data["name"], $data["price"]) ||
            empty($data["category_id"]) ||
            empty(trim($data["name"])) ||
            $data["price"] === "" ||
            !filter_var($data["category_id"], FILTER_VALIDATE_INT) ||
            !filter_var($data["price"], FILTER_VALIDATE_FLOAT)
        ) {
            return false;
        }

        return true;
    }
}