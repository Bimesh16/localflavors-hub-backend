import { DataSource } from 'typeorm';

export default new DataSource({
  type: 'postgres',
  host: 'localhost',
  port: 5432,
  username: 'postgres', // 👈 change this to your Postgres username
  password: 'B!mesh123', // 👈 change this to your Postgres password
  database: 'nepal_mvp', // 👈 make sure you created this DB in Postgres
  entities: [__dirname + '/src/modules/**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/migrations/*{.ts,.js}'],
  synchronize: false,
  logging: true,
});
