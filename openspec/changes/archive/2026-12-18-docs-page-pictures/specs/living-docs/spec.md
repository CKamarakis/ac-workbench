## ADDED Requirements

### Requirement: Pictures per feature

The docs page SHALL show, on each feature (spec) page, the pictures kept by the newest archived change that touched the spec and kept any, under "How it looks", each opening full size. It SHALL list the pictures of older touching changes as links, with the change name and date. A change's kept pictures SHALL belong to every spec its delta touched, with no question asked. The page SHALL link to the picture files rather than embed them. A feature with no kept pictures SHALL look as it did before.

#### Scenario: Newest pictures shown
- **GIVEN** two archived changes touched a spec, and both kept pictures
- **WHEN** the docs page is built
- **THEN** the feature shows the newer change's pictures, and links to the older change's pictures with its name and date

#### Scenario: Pictures belong to every touched spec
- **GIVEN** a change that touched two specs and kept one picture
- **WHEN** the docs page is built
- **THEN** both features show the picture

#### Scenario: No pictures
- **GIVEN** a spec whose changes kept no pictures
- **WHEN** the docs page is built
- **THEN** its page has no "How it looks" section and no empty space

#### Scenario: Change that touched no spec
- **GIVEN** an archived change that kept a picture and touched no spec
- **WHEN** the docs page is built
- **THEN** its picture is a link next to it under "Other archived changes"

#### Scenario: Other files in the pictures folder
- **GIVEN** a `pictures/` folder holding a note next to a picture
- **WHEN** the docs page is built
- **THEN** only the picture is shown
