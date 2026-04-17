export const CATEGORIES = [
  "problem_setting",
  "significance",
  "novelty",
  "objective",
  "methodology",
  "execution",
  "feasibility",
  "impact",
  "implementation",
] as const;

export const EXAMPLE_CONTEXT_TYPES = [
  "background",
  "significance",
  "novelty",
  "methodology",
  "impact",
] as const;

export type Category = (typeof CATEGORIES)[number];
export type ExampleContextType = (typeof EXAMPLE_CONTEXT_TYPES)[number];

export type RegisterExampleInput = {
  context_type: ExampleContextType;
  sentence: string;
};

export type RegisterEntryInput = {
  source_document_id: string;
  term: string;
  normalized_term: string;
  category: Category;
  meaning_summary: string;
  meaning_detailed: string;
  examples: RegisterExampleInput[];
};

export type ConvertResult = {
  source_document_id: string;
  source_path: string;
  converted_text_path: string;
  converter_name: string;
  converter_version: string;
  status: "converted";
};

export type RegisterResult =
  | {
      status: "created";
      created: true;
      entry_id: string;
      normalized_term: string;
    }
  | {
      status: "skipped_duplicate";
      created: false;
      entry_id: string;
      normalized_term: string;
    };

export type SearchRow = {
  entry_id: string;
  term: string;
  category: Category;
  meaning_summary: string;
  example: string;
  score: number;
};

export type BackendSearchResponse = {
  status: "ok";
  results: SearchRow[];
};

export type ExpandQueryResponse = {
  status: "ok";
  raw: string;
  vec_query: string;
  expansion_model: string;
};

export type RerankResponse = {
  status: "ok";
  results: SearchRow[];
  rerank_model: string;
};
