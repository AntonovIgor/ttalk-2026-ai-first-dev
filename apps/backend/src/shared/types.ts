export const TYPES = {
  // Infrastructure
  MikroORM: Symbol.for('MikroORM'),
  EntityManager: Symbol.for('EntityManager'),

  // Users module
  UserRepository: Symbol.for('UserRepository'),
  UserService: Symbol.for('UserService'),
  UserController: Symbol.for('UserController'),

  // Categories module
  CategoryRepository: Symbol.for('CategoryRepository'),
  CategoryService: Symbol.for('CategoryService'),
  CategoryController: Symbol.for('CategoryController'),
} as const;
