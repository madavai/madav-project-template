# main

What this part does: it is what a person runs. It puts the packages together and holds no rule of the product itself.

- It uses a package by its name (`@__NAME__/core`), never by a path into its folder.
- Its checks: `node --test "apps/main/test/*.test.ts"`
