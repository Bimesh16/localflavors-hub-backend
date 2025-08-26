import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema0011724626200000 implements MigrationInterface {
  name = "InitSchema0011724626200000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS pgcrypto`);

    await queryRunner.query(`
      CREATE TYPE provider_type AS ENUM ('HOME_COOK','RESTAURANT','SHOP');
      CREATE TYPE kyc_status AS ENUM ('PENDING','VERIFIED','REJECTED');
      CREATE TYPE request_status AS ENUM ('OPEN','PENDING_CONFIRM','CANCELLED','EXPIRED','ORDERED');
      CREATE TYPE order_kind AS ENUM ('MEAL','SHOP');
      CREATE TYPE order_status AS ENUM ('CONFIRMING','IN_PREP','READY','OUT_FOR_DELIVERY','DELIVERED','CANCELLED');
      CREATE TYPE payment_method AS ENUM ('KHALTI','ESEWA','COD');
      CREATE TYPE payment_status AS ENUM ('INITIATED','AUTHORIZED','CAPTURED','VOIDED','REFUNDED','FAILED');
    `);

    await queryRunner.query(`
      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        phone_e164 TEXT NOT NULL UNIQUE,
        name TEXT,
        email TEXT,
        roles TEXT[] NOT NULL DEFAULT ARRAY['customer'],
        lang TEXT DEFAULT 'en',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE providers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        type provider_type NOT NULL,
        can_deliver BOOLEAN NOT NULL DEFAULT FALSE,
        service_radius_km NUMERIC(5,2) NOT NULL DEFAULT 5,
        geo GEOGRAPHY(POINT,4326),
        kyc_status kyc_status NOT NULL DEFAULT 'PENDING',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE shops (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        provider_id UUID NOT NULL REFERENCES providers(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        description TEXT,
        address_text TEXT,
        plus_code TEXT,
        geo GEOGRAPHY(POINT,4326),
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE products (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        shop_id UUID NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        price_npr INT NOT NULL,
        stock_qty INT NOT NULL DEFAULT 0,
        unit TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE meal_requests (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        customer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        quantity INT NOT NULL,
        price_opts_npr INT[] NOT NULL,
        min_price_npr INT NOT NULL,
        max_price_npr INT NOT NULL,
        delivery_required BOOLEAN NOT NULL DEFAULT TRUE,
        scheduled_at TIMESTAMPTZ,
        location_geo GEOGRAPHY(POINT,4326) NOT NULL,
        radius_m INT NOT NULL DEFAULT 5000,
        status request_status NOT NULL DEFAULT 'OPEN',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE TABLE orders (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        kind order_kind NOT NULL,
        meal_request_id UUID REFERENCES meal_requests(id),
        customer_id UUID NOT NULL REFERENCES users(id),
        provider_id UUID NOT NULL REFERENCES providers(id),
        final_price_npr INT NOT NULL,
        order_status order_status NOT NULL DEFAULT 'CONFIRMING',
        payment_status payment_status NOT NULL DEFAULT 'INITIATED',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE orders`);
    await queryRunner.query(`DROP TABLE meal_requests`);
    await queryRunner.query(`DROP TABLE products`);
    await queryRunner.query(`DROP TABLE shops`);
    await queryRunner.query(`DROP TABLE providers`);
    await queryRunner.query(`DROP TABLE users`);
    await queryRunner.query(`DROP TYPE IF EXISTS provider_type CASCADE`);
    await queryRunner.query(`DROP TYPE IF EXISTS kyc_status CASCADE`);
    await queryRunner.query(`DROP TYPE IF EXISTS request_status CASCADE`);
    await queryRunner.query(`DROP TYPE IF EXISTS order_kind CASCADE`);
    await queryRunner.query(`DROP TYPE IF EXISTS order_status CASCADE`);
    await queryRunner.query(`DROP TYPE IF EXISTS payment_method CASCADE`);
    await queryRunner.query(`DROP TYPE IF EXISTS payment_status CASCADE`);
  }
}
