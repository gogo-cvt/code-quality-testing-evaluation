# Code Quality & Testing Evaluation Project

## Context

You are working for a company that has recently acquired a small e-commerce project. The codebase is functional but lacks proper code quality standards, testing, and modern development practices. Your task is to improve the codebase by implementing various tools and best practices.

## Git Requirements (Mandatory)

### 1. Branch Strategy

- Main branch is protected and cannot be pushed to directly
- Must create the following branches:
  - `feature/eslint-prettier-setup`
  - `feature/testing-setup`
  - `feature/git-hooks`
  - `feature/lighthouse-ci`
- Additional features should follow the pattern: `feature/feature-name`
- Bug fixes should use: `fix/issue-description`
- Each feature/fix must have its own branch

### 2. Commit Message Convention

Must follow the Conventional Commits specification:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

Types:

- `feat`: New feature
- `fix`: Bug fix
- `chore`: Changes to build process or auxiliary tools
- `docs`: Documentation only changes
- `style`: Changes that don't affect code meaning
- `refactor`: Code change that neither fixes a bug nor adds a feature
- `perf`: Code change that improves performance
- `test`: Adding missing tests
- `ci`: Changes to CI configuration files and scripts

Examples:

```
feat(frontend): add user authentication component
fix(backend): resolve CORS issue with products API
test(frontend): add unit tests for ProductList component
chore: update eslint configuration
```

## Main Requirements

### 1. Code Quality Tools Implementation

- [x] Install and configure Prettier with the following requirements:
  - Single quotes
  - No trailing commas
  - 2 spaces indentation
  - 120 characters line length
- [x] Install and configure ESLint:
  - Frontend:
    - Add `eslint-plugin-react` plugin for base React features
    - Add `eslint-plugin-react-hooks` plugin for React hooks best practices
    - Add `eslint-plugin-perfectionist` plugin for code sort
    - Add `eslint-plugin-jsx-a11y` plugin for accessibility
  - Backend:
    - Add `eslint-plugin-n` plugin
    - Add `eslint-plugin-unicorn` plugin
    - Add `eslint-plugin-perfectionist` rules for code sort

Remember to make Prettier and ESLint work together!

### 2. Git Hooks Setup

- [x] Install and configure Husky
- [x] Configure lint-staged
- [x] Implement pre-commit hooks:
  - Run ESLint
  - Run Prettier
  - Run Jest tests related to changed files
- [x] Implement pre-push hooks:
  - Run full test suite
  - Check test coverage thresholds

### 3. Testing Implementation

- [x] Configure Jest for both packages
- [x] Implement test coverage reporting with minimum thresholds:
  - Statements: 80%
  - Branches: 60%
  - Functions: 70%
  - Lines: 80%
- [x] Frontend Tests:
  - Unit tests for all components
  - Integration tests for forms
  - Mock API calls
  - Test authentication flow
- [x] Backend Tests:
  - Unit tests for controllers
  - Integration tests for API endpoints
  - Database operation tests
  - Authentication middleware tests

### 4. Performance Analysis

- [x] Implement Google Lighthouse CI
- [x] Create npm script for running Lighthouse
- [x] Set minimum score thresholds:
  - Performance: 80
  - Accessibility: 100
  - Best Practices: 90
  - SEO: 80

## Bonus Points

### 1. Styling Enhancement

- [ ] Implement Tailwind CSS
- [ ] Add ESLint plugin for Tailwind
- [ ] Create a proper color scheme and design system
- [ ] Implement responsive design
- [ ] Add dark mode support

### 2. Code Quality Enhancements

- [x] Implement TypeScript incrementally in the React frontend
- [x] Add ESLint plugins for TypeScript
- [x] Add a React error boundary around the application
- [x] Manage the frontend session with Zustand
- [x] Add structured backend logging
- [x] Validate backend environment variables and configure the frontend API URL

### 3. Additional Features

- [ ] Add product categories
- [ ] Implement product search
- [ ] Add product sorting and filtering
- [ ] Implement pagination
- [ ] Add user roles (admin/user)

## Project Setup

Copy `packages/backend/env.example` to `packages/backend/.env` and set `JWT_SECRET` to a random secret before starting the backend. `PORT` defaults to `3001`. Set `LOG_LEVEL=error` to hide informational JSON logs. The frontend template is in `packages/frontend/env.example`. For a different API address, set `REACT_APP_API_URL` in `packages/frontend/.env` before starting or building the frontend.

TypeScript is enabled for the React app shell, login, navigation, error boundary and session store. Existing JavaScript files still build and lint. Run `npm run typecheck` to check the TypeScript files.

```bash
# Install dependencies
npm install

# Start development servers
npm run dev

# Run tests
npm run test

# Run tests with coverage and enforce the minimum thresholds
npm run test:coverage

# Run lint
npm run lint

# Run prettier
npm run format

# Build project
npm run build

# Build the frontend and run Lighthouse CI
npm run lighthouse
```

## Testing setup

- Backend: Jest is configured in `packages/backend/jest.config.js` with the Node environment.
- Frontend: Jest uses the existing `react-scripts` setup (jsdom and JSX support), with coverage settings in `packages/frontend/package.json`.
- Axios is transformed during frontend tests so its ES module imports work with the Jest version used by `react-scripts`.
- Name test files `*.test.js` next to the code they test. Frontend tests must be inside `src`.
- `npm test` runs both packages once.
- `npm run test:coverage` checks each package against the thresholds above. Configuring these thresholds does not mean the required coverage has been reached.
- Reports are generated in `packages/backend/coverage/` and `packages/frontend/coverage/`. Open `lcov-report/index.html` for the HTML report.
- Coverage includes JavaScript and TypeScript source files, even untested ones; the frontend bootstrap file `src/index.js` and the test setup file `src/setupTests.js` are excluded.
- To run one package only: `npm test --workspace=backend` or `npm test --workspace=frontend`.
- Before each commit, Husky runs `lint-staged`: ESLint and Prettier run on staged JavaScript files, followed by Jest tests related to changed source files. Staged JSON and Markdown files are formatted with Prettier.
- Before each push, Husky runs `npm run test:coverage` for both packages and enforces the configured coverage thresholds.
- Run `npm run lint` to lint the repository, `npm run format:check` to check formatting, and `npm run test:coverage` to run the full coverage suite manually.
- `npm run lighthouse` builds the frontend for production and audits the `/login` route three times. Each run must meet the minimum scores listed above. Reports are saved in `.lighthouseci/`; the build output is in `packages/frontend/build/`.

### Test suites

- Frontend: component rendering and error boundaries, form submissions and errors, list search/filter/sort, authentication and API hooks, validation/formatting helpers, mocked Axios calls, and the application login/logout flow.
- Backend: controller unit tests with mocked dependencies, JWT authentication middleware, Express endpoint integration tests, real SQLite operations and migrations, and server startup/shutdown.
- Database tests use `connect(':memory:')`; they never open the project's `database.sqlite` file. Importing `server.js` exposes the Express app without starting the development server.
- Database initialization now waits for table creation and sample-data insertion before reporting that the connection is ready. Tests reproduce the premature initialization bug and verify the fix.
- Product validation now accepts zero stock and marks negative stock as invalid; regression tests cover both cases.

### Verified coverage (2026-12-02)

`npm run test:coverage` passes: 14 suites, 158 passing tests. Five additional cases are listed as `todo` and are not executed or counted as passing tests.

| Package  | Statements | Branches | Functions | Lines  |
| -------- | ---------- | -------- | --------- | ------ |
| Minimum  | 80%        | 60%      | 70%       | 80%    |
| Backend  | 93.35%     | 89.87%   | 96.15%    | 93.06% |
| Frontend | 98.40%     | 95.67%   | 100%      | 98.24% |

### Known application issues

These cases are listed as `test.todo`, so Jest reports them separately. They are not passing regression tests and must be implemented when the corresponding application bugs are fixed:

- The product form accepts negative prices and stock.
- The user list's month filter excludes users registered this week.
- Date formatting does not detect invalid date strings.
- Name formatting returns no fallback for whitespace-only names.
- Reading a missing product returns success instead of HTTP 404.

Jest coverage measures executed code, not performance or overall application correctness. Lighthouse scores are measured separately with `npm run lighthouse`; its current configuration audits the login route. Several forms still rely on placeholders without labels, and the code contains costly repeated list calculations and broad Lodash/Moment imports; these may affect other routes' accessibility and performance.

## Notes

- Code must follow community standards
- All tools must be properly configured with appropriate documentation
- Extra attention will be paid to:
  - Code organization
  - Commit messages
  - Documentation quality
  - Test quality
  - Error handling
  - Security practices

## Resources

- [ESLint Documentation](https://eslint.org/)
- [Prettier Documentation](https://prettier.io/)
- [Jest Documentation](https://jestjs.io/)
- [Husky Documentation](https://typicode.github.io/husky/)
- [Lighthouse CI Documentation](https://github.com/GoogleChrome/lighthouse-ci)
- [Tailwind CSS Documentation](https://tailwindcss.com/)
