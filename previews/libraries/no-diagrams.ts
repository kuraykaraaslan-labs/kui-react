// docs-engine draws diagrams with mermaid, loaded only when one is on a page. It is several megabytes, so this sample goes without.
const missing = () => { throw new Error('diagrams are left out of this sample'); };
const mermaid = { initialize: missing, render: missing };
export default mermaid;
