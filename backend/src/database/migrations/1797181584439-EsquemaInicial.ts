import { MigrationInterface, QueryRunner } from "typeorm";

export class EsquemaInicial1797181584439 implements MigrationInterface {
    name = 'EsquemaInicial1797181584439'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "produtos" ("id" SERIAL NOT NULL, "nome" character varying NOT NULL, "categoria" character varying NOT NULL, "unidade" character varying NOT NULL, "preco" numeric(10,2) NOT NULL, "foto" character varying, "estoque_atual" numeric(10,3) NOT NULL DEFAULT '0', "estoque_minimo" numeric(10,3) NOT NULL DEFAULT '0', "codigo_interno" character varying, "ativo" boolean NOT NULL DEFAULT true, "observacoes" text, "data_validade" date, "dias_alerta_vencimento" integer NOT NULL DEFAULT '30', CONSTRAINT "PK_a5d976312809192261ed96174f3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "venda_itens" ("id" SERIAL NOT NULL, "quantidade" numeric(10,3), "peso" numeric(10,3), "subtotal" numeric(10,2) NOT NULL, "vendaId" integer, "produtoId" integer, CONSTRAINT "PK_9a2a52944d45db3c3b7a967272a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "vendas" ("id" SERIAL NOT NULL, "data_hora" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "forma_pagamento" character varying NOT NULL, "valor_total" numeric(10,2) NOT NULL, "usuarioId" integer, CONSTRAINT "PK_371c42d415efbac7097bd08b744" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "usuarios" ("id" SERIAL NOT NULL, "nome" character varying NOT NULL, "email" character varying NOT NULL, "senha_hash" character varying NOT NULL, "papel" character varying NOT NULL DEFAULT 'caixa', "ativo" boolean NOT NULL DEFAULT true, "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_446adfc18b35418aac32ae0b7b5" UNIQUE ("email"), CONSTRAINT "PK_d7281c63c176e152e4c531594a8" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "estoque_movimentos" ("id" SERIAL NOT NULL, "tipo" character varying NOT NULL, "quantidade" numeric(10,3) NOT NULL, "motivo" character varying NOT NULL, "observacao" text, "data_hora" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "produtoId" integer, "usuarioId" integer, CONSTRAINT "PK_5896f46a68432aaad8956cecd53" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "financeiro_contas" ("id" SERIAL NOT NULL, "tipo" character varying NOT NULL, "descricao" character varying NOT NULL, "categoria" character varying NOT NULL, "valor" numeric(10,2) NOT NULL, "vencimento" date NOT NULL, "pago_em" date, "status" character varying NOT NULL DEFAULT 'pendente', "observacao" text, "criado_em" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_b79a8e0a6b50a383de1f20006ac" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "financeiro_movimentos_caixa" ("id" SERIAL NOT NULL, "tipo" character varying NOT NULL, "valor" numeric(10,2) NOT NULL, "forma_pagamento" character varying, "descricao" text, "data_hora" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "usuarioId" integer, "vendaId" integer, CONSTRAINT "PK_8e67533a108ad1c826a7e102d30" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "venda_itens" ADD CONSTRAINT "FK_c138be26cc65e2a663d2dae4297" FOREIGN KEY ("vendaId") REFERENCES "vendas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "venda_itens" ADD CONSTRAINT "FK_a5e8d02474ae2b47f6c8f2a1f2e" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "vendas" ADD CONSTRAINT "FK_6eaa5fc26cdfefbf4b6b10495ef" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "estoque_movimentos" ADD CONSTRAINT "FK_1bbaaeb85ce3bea0a49b8a431a5" FOREIGN KEY ("produtoId") REFERENCES "produtos"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "estoque_movimentos" ADD CONSTRAINT "FK_cbff892ce6136efc4a5b6e80983" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "financeiro_movimentos_caixa" ADD CONSTRAINT "FK_13b9d9a0bfe967e7caf4aece3ee" FOREIGN KEY ("usuarioId") REFERENCES "usuarios"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "financeiro_movimentos_caixa" ADD CONSTRAINT "FK_e4d0d9137639feb0ade4c8c716d" FOREIGN KEY ("vendaId") REFERENCES "vendas"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "financeiro_movimentos_caixa" DROP CONSTRAINT "FK_e4d0d9137639feb0ade4c8c716d"`);
        await queryRunner.query(`ALTER TABLE "financeiro_movimentos_caixa" DROP CONSTRAINT "FK_13b9d9a0bfe967e7caf4aece3ee"`);
        await queryRunner.query(`ALTER TABLE "estoque_movimentos" DROP CONSTRAINT "FK_cbff892ce6136efc4a5b6e80983"`);
        await queryRunner.query(`ALTER TABLE "estoque_movimentos" DROP CONSTRAINT "FK_1bbaaeb85ce3bea0a49b8a431a5"`);
        await queryRunner.query(`ALTER TABLE "vendas" DROP CONSTRAINT "FK_6eaa5fc26cdfefbf4b6b10495ef"`);
        await queryRunner.query(`ALTER TABLE "venda_itens" DROP CONSTRAINT "FK_a5e8d02474ae2b47f6c8f2a1f2e"`);
        await queryRunner.query(`ALTER TABLE "venda_itens" DROP CONSTRAINT "FK_c138be26cc65e2a663d2dae4297"`);
        await queryRunner.query(`DROP TABLE "financeiro_movimentos_caixa"`);
        await queryRunner.query(`DROP TABLE "financeiro_contas"`);
        await queryRunner.query(`DROP TABLE "estoque_movimentos"`);
        await queryRunner.query(`DROP TABLE "usuarios"`);
        await queryRunner.query(`DROP TABLE "vendas"`);
        await queryRunner.query(`DROP TABLE "venda_itens"`);
        await queryRunner.query(`DROP TABLE "produtos"`);
    }

}
