import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// vitest khong bat globals nen Testing Library khong tu don DOM giua cac test
afterEach(() => cleanup());
