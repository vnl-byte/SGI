<?php

namespace Source\Controller;

use Source\Models\Faqs\Faq;
use Source\Models\Faqs\FaqCategory;

class Faqs extends Api
{
    public function listById(array $data): void
    {
        if (
            !isset($data["faq_id"]) ||
            empty($data["faq_id"]) ||
            !filter_var($data["faq_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID da FAQ é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        $faq = new Faq();

        if (!$faq->selectById((int)$data["faq_id"])) {
            $this->call(
                404,
                "not_found",
                "FAQ não encontrada",
                "error"
            )->back(null);
            return;
        }

        $response = [
            "id" => $faq->getId(),
            "faqs_category_id" => $faq->getFaqsCategoryId(),
            "question" => $faq->getQuestion(),
            "answer" => $faq->getAnswer(),
            "active" => $faq->getActive()
        ];

        $this->call(
            200,
            "success",
            "FAQ encontrada",
            "success"
        )->back($response);
    }

    public function listAll(array $data): void
    {
        $faqs = new Faq();

        $this->call(
            200,
            "success",
            "Lista de FAQs",
            "success"
        )->back($faqs->selectAll());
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
                "Os campos faqs_category_id, question e answer são obrigatórios",
                "error"
            )->back(null);
            return;
        }

        $category = new FaqCategory();
        if (!$category->selectById((int)$data["faqs_category_id"])) {
            $this->call(
                404,
                "not_found",
                "Categoria de FAQ não encontrada",
                "error"
            )->back(null);
            return;
        }

        $faq = new Faq(
            null,
            (int)$data["faqs_category_id"],
            trim($data["question"]),
            trim($data["answer"])
        );

        if (!$faq->insert()) {
            $this->call(
                500,
                "internal_server_error",
                $faq->getErrorMessage(),
                "error"
            )->back(null);
            return;
        }

        $response = [
            "id" => $faq->getId(),
            "faqs_category_id" => $faq->getFaqsCategoryId(),
            "question" => $faq->getQuestion(),
            "answer" => $faq->getAnswer(),
            "active" => $faq->getActive()
        ];

        $this->call(
            201,
            "success",
            "FAQ inserida com sucesso",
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
            !isset($data["faq_id"]) ||
            empty($data["faq_id"]) ||
            !filter_var($data["faq_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID da FAQ é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        if (!$this->validate($data)) {
            $this->call(
                400,
                "bad_request",
                "Os campos faqs_category_id, question e answer são obrigatórios",
                "error"
            )->back(null);
            return;
        }

        $faqExists = new Faq();
        if (!$faqExists->selectById((int)$data["faq_id"])) {
            $this->call(
                404,
                "not_found",
                "FAQ não encontrada",
                "error"
            )->back(null);
            return;
        }

        $category = new FaqCategory();
        if (!$category->selectById((int)$data["faqs_category_id"])) {
            $this->call(
                404,
                "not_found",
                "Categoria de FAQ não encontrada",
                "error"
            )->back(null);
            return;
        }

        $faq = new Faq(
            null,
            (int)$data["faqs_category_id"],
            trim($data["question"]),
            trim($data["answer"]),
            $faqExists->getActive()
        );

        if (!$faq->updateById((int)$data["faq_id"])) {
            $this->call(
                500,
                "internal_server_error",
                $faq->getErrorMessage(),
                "error"
            )->back(null);
            return;
        }

        $updatedFaq = new Faq();
        $updatedFaq->selectById((int)$data["faq_id"]);

        $response = [
            "id" => $updatedFaq->getId(),
            "faqs_category_id" => $updatedFaq->getFaqsCategoryId(),
            "question" => $updatedFaq->getQuestion(),
            "answer" => $updatedFaq->getAnswer(),
            "active" => $updatedFaq->getActive()
        ];

        $this->call(
            200,
            "success",
            "FAQ atualizada com sucesso",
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
            !isset($data["faq_id"]) ||
            empty($data["faq_id"]) ||
            !filter_var($data["faq_id"], FILTER_VALIDATE_INT)
        ) {
            $this->call(
                400,
                "bad_request",
                "ID da FAQ é obrigatório e deve ser um número inteiro",
                "error"
            )->back(null);
            return;
        }

        $faq = new Faq();

        if (!$faq->softDeleteById((int)$data["faq_id"])) {
            $this->call(
                404,
                "not_found",
                "FAQ não encontrada ou já inativa",
                "error"
            )->back(null);
            return;
        }

        $this->call(
            200,
            "success",
            "FAQ excluída com sucesso",
            "success"
        )->back(null);
    }

    private function validate(array $data): bool
    {
        if (
            !isset($data["faqs_category_id"], $data["question"], $data["answer"]) ||
            empty($data["faqs_category_id"]) ||
            empty(trim($data["question"])) ||
            empty(trim($data["answer"])) ||
            !filter_var($data["faqs_category_id"], FILTER_VALIDATE_INT)
        ) {
            return false;
        }

        return true;
    }
}