import { readdir } from "node:fs/promises";
import { join } from "node:path";
import {
  HEADING_PREFIX,
  MALFORMED_FORM_MESSAGE,
  MARKDOWN_FIELD_TYPE,
  TEMPLATE_CONFIG_FILE,
  TEMPLATE_FILE_SUFFIX,
} from "./constants";
import type { IssueForm } from "./types";

interface FormField {
  type: string;
  attributes?: { label?: string };
  validations?: { required?: boolean };
}

interface FormDefinition {
  name: string;
  body: FormField[];
}

export async function loadIssueForms(directory: string): Promise<IssueForm[]> {
  const fileNames = await readdir(directory);
  const formFileNames = fileNames.filter(isFormFile);
  return Promise.all(formFileNames.map((fileName) => loadIssueForm(join(directory, fileName))));
}

function isFormFile(fileName: string): boolean {
  return fileName.endsWith(TEMPLATE_FILE_SUFFIX) && fileName !== TEMPLATE_CONFIG_FILE;
}

async function loadIssueForm(path: string): Promise<IssueForm> {
  const definition = Bun.YAML.parse(await Bun.file(path).text()) as FormDefinition;
  if (!Array.isArray(definition?.body)) throw new Error(`${path}: ${MALFORMED_FORM_MESSAGE}`);
  return { name: definition.name, requiredHeadings: requiredHeadingsOf(definition) };
}

function requiredHeadingsOf(definition: FormDefinition): string[] {
  return definition.body
    .filter((field) => field.type !== MARKDOWN_FIELD_TYPE && field.validations?.required)
    .map((field) => `${HEADING_PREFIX}${field.attributes?.label}`);
}
