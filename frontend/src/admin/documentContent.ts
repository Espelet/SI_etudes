/** Typed structured document content and blank draft initialization. */
export interface Control {
  characteristic: string;
  expected_value: string;
  tolerance: string;
  method: string;
}
export interface Operation {
  title: string;
  instructions: string;
  tools: string[];
  controls: Control[];
}
export interface DocumentContent {
  purpose: string;
  safety_instructions: string;
  operations: Operation[];
  conclusion: string;
}
export const emptyContent = (): DocumentContent => ({
  purpose: '',
  safety_instructions: '',
  operations: [],
  conclusion: '',
});
