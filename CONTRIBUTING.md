# Branch workflow

- `main`: released versions only. Every merge into `main` is a new version and gets a tag (`v0.1.0`, `v0.2.0`, ...).
- `develop`: the integration branch. All work lands here first.
- Feature branches: always branch from `develop`, named `feature/<short-name>` (or `fix/<short-name>`), and merge back into `develop` by pull request.
- Release: open a pull request from `develop` into `main`. After it merges, tag the merge commit with the next version.

Never branch from `main` and never commit to `main` directly.
