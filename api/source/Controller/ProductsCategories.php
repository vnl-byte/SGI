<?php

namespace Source\Controller;

use Source\Models\Store\ProductCategory;

class ProductsCategories extends Api
{
    public function listById(array $data): void
    {
        if (
            !isset($data["category_id"]) ||
            empty($data["category_id"]) ||
            !filter_var($data["category_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID da categoria é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        $category = new ProductCategory();

        if (!$category->selectById((int)$data["category_id"])) {
            $this->call(
                404,
                "not_found",
                "Categoria não encontrada",
                "error"
            )->back(null);
            return;
        }

        $response = [
            "id" => $category->getId(),
            "name" => $category->getName(),
            "active" => $category->getActive()
        ];

        $this->call(
            200,
            "success",
            "Categoria encontrada",
            "success"
        )->back($response);
    }

    public function listAll(array $data): void
    {
        $categories = new ProductCategory();

        $this->call(
            200,
            "success",
            "Lista de Categorias de Produtos",
            "success"
        )->back($categories->selectAll());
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
                "O campo name é obrigatório",
                "error"
            )->back(null);
            return;
        }

        $category = new ProductCategory(
            null,
            trim($data["name"])
        );

        if (!$category->insert()) {
            $this->call(
                500,
                "internal_server_error",
                $category->getErrorMessage(),
                "error"
            )->back(null);
            return;
        }

        $response = [
            "id" => $category->getId(),
            "name" => $category->getName(),
            "active" => $category->getActive()
        ];

        $this->call(
            201,
            "success",
            "Categoria inserida com sucesso",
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
            !isset($data["category_id"]) ||
            empty($data["category_id"]) ||
            !filter_var($data["category_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID da categoria é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        if (!$this->validate($data)) {
            $this->call(
                400,
                "bad_request",
                "O campo name é obrigatório",
                "error"
            )->back(null);
            return;
        }

        $categoryExists = new ProductCategory();

        if (!$categoryExists->selectById((int)$data["category_id"])) {
            $this->call(
                404,
                "not_found",
                "Categoria não encontrada",
                "error"
            )->back(null);
            return;
        }

        $category = new ProductCategory(
            null,
            trim($data["name"]),
            $categoryExists->getActive()
        );

        if (!$category->updateById((int)$data["category_id"])) {
            $this->call(
                500,
                "internal_server_error",
                $category->getErrorMessage(),
                "error"
            )->back(null);
            return;
        }

        $updatedCategory = new ProductCategory();
        $updatedCategory->selectById((int)$data["category_id"]);

        $response = [
            "id" => $updatedCategory->getId(),
            "name" => $updatedCategory->getName(),
            "active" => $updatedCategory->getActive()
        ];

        $this->call(
            200,
            "success",
            "Categoria atualizada com sucesso",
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
            !isset($data["category_id"]) ||
            empty($data["category_id"]) ||
            !filter_var($data["category_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID da categoria é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        $category = new ProductCategory();

        if (!$category->softDeleteById((int)$data["category_id"])) {
            $this->call(
                404,
                "not_found",
                "Categoria não encontrada ou já inativa",
                "error"
            )->back(null);
            return;
        }

        $this->call(
            200,
            "success",
            "Categoria excluída com sucesso",
            "success"
        )->back(null);
    }

    private function validate(array $data): bool
    {
        if (
            !isset($data["name"]) ||
            empty(trim($data["name"]))
        ) {
            return false;
        }

        return true;
    }
}