## ADDED Requirements

### Requirement: Two OpenSpec installs named
When OpenSpec is present, the setup check SHALL look for every copy of `openspec` on PATH and in the npm global folders. When two copies print different versions, it SHALL add one warning naming each path and version and which one runs first. It SHALL change nothing.

#### Scenario: Two installs, different versions
- **GIVEN** OpenSpec 2.2.0 from a Node version manager first on PATH, and 1.14.3 in the npm global folder
- **WHEN** setup plans
- **THEN** one warning names both paths with their versions, the first marked as the one that runs, and nothing is installed or removed for it

#### Scenario: First copy's version can't be read
- **GIVEN** three copies: the first on PATH prints no version, the others 2.2.0 and 1.14.3
- **WHEN** setup plans
- **THEN** the warning marks the first copy as the one that runs, with "version not readable", and lists the other two with their versions

#### Scenario: One install, or the same version twice
- **WHEN** setup finds one copy, or several that print the same version
- **THEN** no warning is added
