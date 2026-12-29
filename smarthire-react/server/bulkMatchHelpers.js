import crypto from 'crypto';

/**
 * Enterprise skill taxonomy with boundary-safe regex matching and alias normalization.
 * Prevents false substring matches (e.g. "java" inside "javascript", "git" inside "digital").
 */
const SKILL_DEFINITIONS = [
  // Salesforce Ecosystem
  { name: 'Salesforce', patterns: ['salesforce', 'sfdc'] },
  { name: 'Apex', patterns: ['apex', 'apex triggers', 'batch apex', 'queueable apex'] },
  { name: 'LWC', patterns: ['lwc', 'lightning web components', 'lightning web component'] },
  { name: 'Aura', patterns: ['aura components', 'aura framework', 'lightning aura'] },
  { name: 'Visualforce', patterns: ['visualforce', 'vf pages'] },
  { name: 'SOQL', patterns: ['soql'] },
  { name: 'SOSL', patterns: ['sosl'] },
  { name: 'Salesforce Flows', patterns: ['salesforce flows', 'flow builder', 'record-triggered flow', 'screen flow'] },
  { name: 'Sales Cloud', patterns: ['sales cloud'] },
  { name: 'Service Cloud', patterns: ['service cloud'] },
  { name: 'Experience Cloud', patterns: ['experience cloud', 'community cloud'] },
  { name: 'Data Cloud', patterns: ['data cloud', 'salesforce genie'] },
  { name: 'Marketing Cloud', patterns: ['marketing cloud', 'sfmc', 'pardot', 'account engagement'] },
  { name: 'CPQ', patterns: ['cpq', 'salesforce cpq', 'steelbrick'] },
  { name: 'MuleSoft', patterns: ['mulesoft', 'mule 4', 'anypoint'] },
  { name: 'Agentforce', patterns: ['agentforce', 'einstein copilot'] },
  { name: 'OmniStudio', patterns: ['omnistudio', 'vlocity', 'omniscript', 'flexcards', 'dataraptor'] },
  { name: 'Salesforce DX', patterns: ['sfdx', 'salesforce dx', 'scratch orgs'] },
  { name: 'Copado', patterns: ['copado'] },
  { name: 'Gearset', patterns: ['gearset'] },
  { name: 'Field Service Lightning', patterns: ['field service lightning', 'salesforce field service', 'fsl'] },
  { name: 'Health Cloud', patterns: ['health cloud'] },
  { name: 'Financial Services Cloud', patterns: ['financial services cloud'] },
  { name: 'Platform Events', patterns: ['platform events', 'change data capture'] },
  { name: 'CRM Analytics', patterns: ['crm analytics', 'tableau crm', 'einstein analytics'] },
  { name: 'Shield', patterns: ['salesforce shield', 'platform encryption'] },

  // AI / ML / GenAI
  { name: 'Python', patterns: ['python'] },
  { name: 'PyTorch', patterns: ['pytorch'] },
  { name: 'TensorFlow', patterns: ['tensorflow'] },
  { name: 'LangChain', patterns: ['langchain'] },
  { name: 'LangGraph', patterns: ['langgraph'] },
  { name: 'RAG', patterns: ['rag', 'retrieval augmented generation', 'retrieval-augmented generation'] },
  { name: 'LLM', patterns: ['llm', 'llms', 'large language models', 'generative ai', 'genai', 'gen ai'] },
  { name: 'OpenAI', patterns: ['openai', 'gpt-4', 'gpt-4o', 'azure openai'] },
  { name: 'Gemini', patterns: ['gemini api', 'google gemini'] },
  { name: 'Vertex AI', patterns: ['vertex ai'] },
  { name: 'AWS Bedrock', patterns: ['bedrock', 'aws bedrock', 'amazon bedrock'] },
  { name: 'Hugging Face', patterns: ['hugging face', 'huggingface', 'transformers'] },
  { name: 'NLP', patterns: ['nlp', 'natural language processing'] },
  { name: 'Computer Vision', patterns: ['computer vision', 'opencv', 'yolo'] },
  { name: 'Scikit-learn', patterns: ['scikit-learn', 'sklearn'] },
  { name: 'MLOps', patterns: ['mlops', 'sagemaker', 'mlflow', 'kubeflow'] },
  { name: 'FastAPI', patterns: ['fastapi'] },
  { name: 'Flask', patterns: ['flask'] },
  { name: 'Django', patterns: ['django'] },
  { name: 'Vector DB', patterns: ['pinecone', 'weaviate', 'qdrant', 'chromadb', 'pgvector', 'milvus', 'vector database'] },

  // Backend & Full-Stack
  { name: 'Java', patterns: ['java', 'core java', 'java 8', 'java 11', 'java 17', 'java 21'] },
  { name: 'Spring Boot', patterns: ['spring boot', 'springboot'] },
  { name: 'Spring Framework', patterns: ['spring framework', 'spring mvc', 'spring cloud', 'spring security'] },
  { name: 'Microservices', patterns: ['microservices', 'microservice'] },
  { name: 'Hibernate', patterns: ['hibernate', 'jpa'] },
  { name: 'J2EE', patterns: ['j2ee', 'jakarta ee'] },
  { name: 'JavaScript', patterns: ['javascript', 'ecmascript', 'es6'] },
  { name: 'TypeScript', patterns: ['typescript'] },
  { name: 'React', patterns: ['react', 'react.js', 'reactjs'] },
  { name: 'Next.js', patterns: ['next.js', 'nextjs'] },
  { name: 'Redux', patterns: ['redux', 'redux toolkit'] },
  { name: 'Angular', patterns: ['angular', 'angularjs'] },
  { name: 'Vue.js', patterns: ['vue', 'vue.js', 'vuejs', 'nuxt'] },
  { name: 'Node.js', patterns: ['node.js', 'nodejs'] },
  { name: 'Express.js', patterns: ['express.js', 'expressjs'] },
  { name: 'GraphQL', patterns: ['graphql', 'apollo'] },
  { name: 'REST API', patterns: ['rest api', 'restful', 'rest apis', 'openapi', 'swagger'] },
  { name: 'SOAP API', patterns: ['soap', 'soap api', 'wsdl'] },
  { name: 'HTML5', patterns: ['html', 'html5'] },
  { name: 'CSS3', patterns: ['css', 'css3', 'scss', 'sass'] },
  { name: 'Tailwind CSS', patterns: ['tailwind', 'tailwind css'] },
  { name: 'C#', patterns: ['c#', 'csharp'] },
  { name: '.NET', patterns: ['.net', '.net core', 'dotnet', '.net framework', '.net 6', '.net 8'] },
  { name: 'ASP.NET', patterns: ['asp.net', 'asp.net core', 'asp.net mvc'] },
  { name: 'Entity Framework', patterns: ['entity framework', 'ef core'] },
  { name: 'Blazor', patterns: ['blazor'] },
  { name: 'Golang', patterns: ['golang', 'go language'] },
  { name: 'Rust', patterns: ['rustlang'] },
  { name: 'PHP', patterns: ['php', 'laravel', 'symfony'] },
  { name: 'Ruby on Rails', patterns: ['ruby on rails', 'ror'] },
  { name: 'C++', patterns: ['c++'] },
  { name: 'React Native', patterns: ['react native'] },
  { name: 'Flutter', patterns: ['flutter', 'dart'] },
  { name: 'iOS', patterns: ['swift', 'swiftui', 'ios development', 'objective-c'] },
  { name: 'Android', patterns: ['kotlin', 'android sdk', 'jetpack compose'] },

  // Cloud / DevOps / Infrastructure
  { name: 'AWS', patterns: ['aws', 'amazon web services', 'ec2', 's3', 'lambda', 'eks', 'ecs', 'rds', 'cloudfront', 'cloudformation'] },
  { name: 'Azure', patterns: ['azure', 'microsoft azure', 'aks', 'azure devops', 'azure functions', 'arm templates'] },
  { name: 'GCP', patterns: ['gcp', 'google cloud', 'google cloud platform', 'gke', 'cloud run'] },
  { name: 'Kubernetes', patterns: ['kubernetes', 'k8s'] },
  { name: 'Docker', patterns: ['docker', 'containerization'] },
  { name: 'Terraform', patterns: ['terraform', 'opentofu'] },
  { name: 'Ansible', patterns: ['ansible'] },
  { name: 'Helm', patterns: ['helm', 'helm charts'] },
  { name: 'Jenkins', patterns: ['jenkins'] },
  { name: 'GitHub Actions', patterns: ['github actions'] },
  { name: 'GitLab CI', patterns: ['gitlab ci', 'gitlab ci/cd'] },
  { name: 'CI/CD', patterns: ['ci/cd', 'cicd'] },
  { name: 'DevOps', patterns: ['devops', 'devsecops', 'sre', 'site reliability'] },
  { name: 'Git', patterns: ['git', 'github', 'gitlab', 'bitbucket'] },
  { name: 'Linux', patterns: ['linux', 'ubuntu', 'rhel', 'centos', 'bash', 'shell scripting'] },
  { name: 'PowerShell', patterns: ['powershell'] },
  { name: 'VMware', patterns: ['vmware', 'vsphere', 'esxi'] },
  { name: 'Datadog', patterns: ['datadog'] },
  { name: 'Prometheus', patterns: ['prometheus'] },
  { name: 'Grafana', patterns: ['grafana'] },
  { name: 'OpenTelemetry', patterns: ['opentelemetry', 'dynatrace', 'new relic', 'appdynamics'] },

  // Security & Networking
  { name: 'Cybersecurity', patterns: ['cybersecurity', 'information security', 'infosec', 'appsec'] },
  { name: 'Splunk', patterns: ['splunk'] },
  { name: 'SIEM', patterns: ['siem', 'sentinel', 'qradar'] },
  { name: 'IAM', patterns: ['iam', 'identity and access management', 'entra id', 'sailpoint', 'cyberark'] },
  { name: 'Okta', patterns: ['okta'] },
  { name: 'OAuth/OIDC', patterns: ['oauth', 'oauth2', 'openid connect', 'oidc', 'jwt'] },
  { name: 'SAML/SSO', patterns: ['saml', 'sso', 'single sign-on'] },
  { name: 'Zero Trust', patterns: ['zero trust'] },
  { name: 'Compliance', patterns: ['soc 2', 'soc2', 'hipaa', 'nist', 'fedramp', 'iso 27001', 'pci-dss', 'gdpr'] },
  { name: 'Palo Alto', patterns: ['palo alto', 'panorama'] },
  { name: 'Cisco', patterns: ['cisco', 'ccna', 'ccnp', 'ccie'] },
  { name: 'Firewall', patterns: ['firewall', 'fortinet', 'fortigate', 'checkpoint'] },
  { name: 'Network Security', patterns: ['network security', 'vpn', 'sd-wan', 'ids/ips'] },
  { name: 'Routing & Switching', patterns: ['routing', 'switching', 'bgp', 'ospf', 'vlan', 'mpls'] },
  { name: 'Active Directory', patterns: ['active directory', 'ldap', 'kerberos', 'group policy'] },
  { name: 'CrowdStrike', patterns: ['crowdstrike', 'falcon'] },

  // Data, Databases & Messaging
  { name: 'SQL', patterns: ['sql'] },
  { name: 'PostgreSQL', patterns: ['postgresql', 'postgres'] },
  { name: 'MySQL', patterns: ['mysql', 'mariadb'] },
  { name: 'Oracle DB', patterns: ['oracle', 'oracle db', 'pl/sql'] },
  { name: 'SQL Server', patterns: ['sql server', 'mssql', 't-sql', 'ssrs', 'ssis', 'ssas'] },
  { name: 'MongoDB', patterns: ['mongodb'] },
  { name: 'Redis', patterns: ['redis'] },
  { name: 'DynamoDB', patterns: ['dynamodb'] },
  { name: 'Cassandra', patterns: ['cassandra'] },
  { name: 'Elasticsearch', patterns: ['elasticsearch', 'opensearch', 'elk'] },
  { name: 'Snowflake', patterns: ['snowflake'] },
  { name: 'Databricks', patterns: ['databricks', 'delta lake', 'unity catalog'] },
  { name: 'BigQuery', patterns: ['bigquery'] },
  { name: 'Redshift', patterns: ['redshift'] },
  { name: 'Synapse', patterns: ['azure synapse', 'microsoft fabric'] },
  { name: 'Apache Spark', patterns: ['apache spark', 'pyspark'] },
  { name: 'Kafka', patterns: ['kafka', 'confluent'] },
  { name: 'RabbitMQ', patterns: ['rabbitmq', 'sqs', 'active mq', 'activemq'] },
  { name: 'Airflow', patterns: ['airflow', 'apache airflow'] },
  { name: 'dbt', patterns: ['dbt', 'dbt core', 'dbt cloud'] },
  { name: 'ETL', patterns: ['etl', 'elt'] },
  { name: 'Informatica', patterns: ['informatica', 'iics', 'powercenter'] },
  { name: 'Talend', patterns: ['talend'] },
  { name: 'DataStage', patterns: ['datastage'] },
  { name: 'Power BI', patterns: ['power bi', 'powerbi', 'dax'] },
  { name: 'Tableau', patterns: ['tableau'] },
  { name: 'Looker', patterns: ['looker'] },
  { name: 'Qlik', patterns: ['qlik', 'qliksense'] },
  { name: 'Data Governance', patterns: ['data governance', 'data lineage', 'data catalog', 'mdm'] },
  { name: 'Collibra', patterns: ['collibra'] },
  { name: 'Alation', patterns: ['alation'] },
  { name: 'Purview', patterns: ['purview', 'microsoft purview'] },
  { name: 'Data Engineering', patterns: ['data engineering', 'data engineer', 'data pipeline', 'data pipelines'] },
  { name: 'Data Warehouse', patterns: ['data warehouse', 'data warehousing', 'star schema', 'snowflake schema'] },
  { name: 'Hadoop', patterns: ['hadoop', 'hive', 'hdfs'] },

  // ERP / ITSM / Platforms
  { name: 'SAP', patterns: ['sap', 'sap ecc'] },
  { name: 'SAP S/4HANA', patterns: ['s/4hana', 's4hana', 'sap hana'] },
  { name: 'SAP ABAP', patterns: ['abap'] },
  { name: 'SAP FICO', patterns: ['sap fico', 'fi/co'] },
  { name: 'Workday', patterns: ['workday', 'workday studio', 'workday hcm'] },
  { name: 'ServiceNow', patterns: ['servicenow', 'snow itsm', 'cmdb'] },
  { name: 'Dynamics 365', patterns: ['dynamics 365', 'd365', 'power platform', 'power automate', 'power apps'] },
  { name: 'PeopleSoft', patterns: ['peoplesoft'] },
  { name: 'Oracle Cloud', patterns: ['oracle fusion', 'oracle cloud erp', 'oracle hcm'] },
  { name: 'SharePoint', patterns: ['sharepoint'] },
  { name: 'Jira', patterns: ['jira'] },
  { name: 'Confluence', patterns: ['confluence'] },

  // QA / Testing
  { name: 'QA Automation', patterns: ['qa automation', 'test automation', 'automation testing'] },
  { name: 'SDET', patterns: ['sdet'] },
  { name: 'Selenium', patterns: ['selenium', 'selenium webdriver'] },
  { name: 'Cypress', patterns: ['cypress'] },
  { name: 'Playwright', patterns: ['playwright'] },
  { name: 'TestNG', patterns: ['testng'] },
  { name: 'JUnit', patterns: ['junit', 'pytest', 'nunit', 'jest'] },
  { name: 'Cucumber', patterns: ['cucumber', 'bdd', 'gherkin'] },
  { name: 'Postman', patterns: ['postman', 'rest assured', 'restassured'] },
  { name: 'JMeter', patterns: ['jmeter', 'loadrunner', 'k6', 'gatling', 'performance testing'] },
  { name: 'Appium', patterns: ['appium'] },
  { name: 'Manual Testing', patterns: ['manual testing', 'regression testing', 'sanity testing', 'smoke testing'] },

  // BA / PM / Mainframe
  { name: 'Business Analysis', patterns: ['business analysis', 'business analyst'] },
  { name: 'Requirements Gathering', patterns: ['requirements gathering', 'requirement gathering', 'elicitation'] },
  { name: 'User Stories', patterns: ['user stories', 'backlog refinement'] },
  { name: 'Agile', patterns: ['agile', 'kanban', 'safe'] },
  { name: 'Scrum', patterns: ['scrum', 'scrum master', 'csm'] },
  { name: 'BRD/FRD', patterns: ['brd', 'frd', 'srs', 'functional requirements'] },
  { name: 'UAT', patterns: ['uat', 'user acceptance testing'] },
  { name: 'Project Management', patterns: ['project management', 'pmp', 'program management'] },
  { name: 'Product Management', patterns: ['product management', 'product owner', 'cspo'] },
  { name: 'ITIL', patterns: ['itil', 'itsm'] },
  { name: 'COBOL', patterns: ['cobol'] },
  { name: 'Mainframe', patterns: ['mainframe', 'z/os', 'jcl', 'cics', 'db2', 'vsam'] }
];

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const COMPILED_SKILL_PATTERNS = SKILL_DEFINITIONS.map((def) => ({
  name: def.name,
  regexes: def.patterns.map((p) => {
    const escaped = escapeRegex(p);
    // Strict token boundary that still permits sentence-ending punctuation (e.g. "Agentforce.")
    // while preventing false matches inside compounds (e.g. "Java" inside "JavaScript", "Git" inside "digital")
    const prefix = p.startsWith('.') ? '(?:^|[^a-zA-Z0-9+#])' : '(?:^|[^a-zA-Z0-9+#])';
    const suffix = '(?=$|[^a-zA-Z0-9+#.]|\\.(?![a-zA-Z0-9]))';
    return new RegExp(`${prefix}${escaped}${suffix}`, 'i');
  })
}));

/**
 * Extract canonical skills accurately from resume text using token boundaries.
 * Never fabricates fallback skills when text is empty or unmatched.
 */
export function extractSkillsAccurate(text = '', maxSkills = 40) {
  const input = String(text || '');
  if (!input.trim()) return [];
  const found = [];
  for (const def of COMPILED_SKILL_PATTERNS) {
    if (def.regexes.some((rx) => rx.test(input))) {
      found.push(def.name);
      if (found.length >= maxSkills) break;
    }
  }
  return found;
}

/**
 * Honest work authorization extractor.
 * Returns 'Not Specified' when there is no explicit evidence (never fabricates US Citizen or H-1B).
 */
export function extractVisaStatus(text = '', filenameHint = '') {
  const corpus = `${String(filenameHint || '')}\n${String(text || '')}`;
  if (!corpus.trim()) return 'Not Specified';

  const checks = [
    { label: 'US Citizen', rx: /\b(?:u\.?\s*s\.?\s*citizen|united states citizen|\busc\b)\b/i },
    { label: 'Green Card', rx: /\b(?:green\s*card|permanent\s*resident|\bgc\b(?!\s*ead))\b/i },
    { label: 'GC EAD', rx: /\bgc[\s/-]*ead\b/i },
    { label: 'H4 EAD', rx: /\bh[\s-]*4[\s/-]*ead\b/i },
    { label: 'OPT EAD', rx: /\b(?:opt[\s/-]*ead|stem[\s/-]*opt|f[\s-]*1[\s/-]*opt)\b/i },
    { label: 'CPT', rx: /\b(?:f[\s-]*1[\s/-]*cpt|\bcpt\b)\b/i },
    { label: 'TN Visa', rx: /\btn[\s-]*(?:visa|1|status)\b/i },
    { label: 'H-1B', rx: /\b(?:h[\s-]*1b|i[\s-]*797)\b/i },
    { label: 'L-1', rx: /\bl[\s-]*1[ab]?\s*(?:visa|status)?\b/i },
    { label: 'L2 EAD', rx: /\bl[\s-]*2[\s/-]*ead\b/i },
    { label: 'EAD', rx: /\bead\b/i }
  ];

  // Check explicit Visa/Work Auth line first for highest precision
  const explicitLineMatch = corpus.match(/(?:visa|work\s*auth(?:orization)?|immigration\s*status|citizenship)\s*[:\-]\s*([^\r\n]{2,55})/i);
  if (explicitLineMatch) {
    const line = explicitLineMatch[1];
    for (const c of checks) {
      if (c.rx.test(line)) return c.label;
    }
  }

  for (const c of checks) {
    if (c.rx.test(corpus)) return c.label;
  }

  return 'Not Specified';
}

/**
 * Deterministic SHA-256 hash for file deduplication and cross-vendor duplicate detection.
 */
export function computeContentHash(input) {
  if (!input) return '';
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function normalizeNameToken(name = '') {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\b(mr|mrs|ms|dr|resume|cv|updated|final|profile|consultant|candidate)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeEmail(email = '') {
  const e = String(email || '').toLowerCase().trim();
  if (!e || !e.includes('@') || e === '—') return '';
  return e;
}

function getCandidateVendorLabel(item = {}) {
  return String(item.vendorName || item.vendorEmail || item.source || '').trim();
}

/**
 * Detect duplicates both within the current batch (cross-vendor submissions of the same consultant)
 * and against already-stored candidates in candidatesStore.
 */
export function detectCrossVendorDuplicates(items = [], existingStore = []) {
  const existingByEmail = new Map();
  const existingByName = new Map();
  const existingByHash = new Map();

  for (const ex of (existingStore || [])) {
    if (!ex) continue;
    const exId = String(ex.id || ex.candidate_id || ex.canId || '');
    const exEmail = normalizeEmail(ex.email);
    const exName = normalizeNameToken(ex.name);
    const exHash = String(ex.resumeHash || '').trim();

    if (exEmail && !existingByEmail.has(exEmail)) existingByEmail.set(exEmail, exId);
    if (exName && exName.split(' ').length >= 2 && !existingByName.has(exName)) existingByName.set(exName, exId);
    if (exHash && !existingByHash.has(exHash)) existingByHash.set(exHash, exId);
  }

  // Group items within current batch using union-find style cluster keys
  const keyToGroupId = new Map();
  const groups = new Map();
  let nextGroup = 1;

  const getItemKeys = (item) => {
    const keys = [];
    const em = normalizeEmail(item.email);
    const nm = normalizeNameToken(item.name);
    const h = String(item.resumeHash || '').trim();
    if (h && h.length >= 16) keys.push(`h:${h}`);
    if (em) keys.push(`e:${em}`);
    if (nm && nm.split(' ').length >= 2) keys.push(`n:${nm}`);
    return keys;
  };

  for (let i = 0; i < items.length; i++) {
    const keys = getItemKeys(items[i]);
    let groupId = null;
    for (const k of keys) {
      if (keyToGroupId.has(k)) {
        groupId = keyToGroupId.get(k);
        break;
      }
    }
    if (!groupId) groupId = `DUP-${nextGroup++}`;
    for (const k of keys) keyToGroupId.set(k, groupId);
    if (!groups.has(groupId)) groups.set(groupId, []);
    groups.get(groupId).push(i);
  }

  return items.map((item, idx) => {
    const keys = getItemKeys(item);
    let groupId = null;
    for (const k of keys) {
      if (keyToGroupId.has(k)) {
        groupId = keyToGroupId.get(k);
        break;
      }
    }
    const members = (groupId && groups.get(groupId)) || [idx];
    const isDuplicateInBatch = members.length > 1;
    const vendorSet = new Set();
    for (const mIdx of members) {
      const vl = getCandidateVendorLabel(items[mIdx]);
      if (vl) vendorSet.add(vl);
    }

    const em = normalizeEmail(item.email);
    const nm = normalizeNameToken(item.name);
    const h = String(item.resumeHash || '').trim();
    const existingCandidateId =
      (h && existingByHash.get(h)) ||
      (em && existingByEmail.get(em)) ||
      (nm && nm.split(' ').length >= 2 && existingByName.get(nm)) ||
      null;

    return {
      duplicateGroupId: isDuplicateInBatch ? groupId : null,
      duplicateCount: members.length,
      isDuplicateInBatch,
      duplicateVendors: isDuplicateInBatch ? Array.from(vendorSet) : [],
      alreadyInDb: Boolean(existingCandidateId),
      existingCandidateId
    };
  });
}

const SUBJECT_STOP_WORDS = new Set([
  're', 'fwd', 'fw', 'resume', 'profile', 'submission', 'candidate', 'consultant', 'immediate',
  'available', 'looking', 'for', 'the', 'and', 'with', 'our', 'new', 'hotlist', 'updated',
  'remote', 'hybrid', 'onsite', 'contract', 'c2c', 'w2', '1099', 'hiring', 'urgent', 'req',
  'job', 'role', 'position', 'opportunity', 'application', 'hi', 'hello', 'omkesh', 'reg',
  'senior', 'sr', 'jr', 'junior', 'lead', 'usa', 'us', 'tx', 'ca', 'ny', 'nj', 'va', 'wi',
  'il', 'fl', 'ga', 'nc', 'oh', 'mi', 'pa', 'ma', 'wa', 'co', 'az', 'md', 'mn', 'in'
]);

function tokenizeTitle(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9#+.]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !SUBJECT_STOP_WORDS.has(t));
}

/**
 * Conservatively match an incoming email subject to an open requisition.
 */
export function suggestReqFromSubject(subject = '', candidateSkills = [], openJobs = []) {
  if (!subject || !Array.isArray(openJobs) || openJobs.length === 0) return null;
  const subStr = String(subject || '').toLowerCase();

  // 1. Exact Req ID match (5+ digits)
  for (const j of openJobs) {
    if (!j) continue;
    const rawId = String(j.id || j.reqId || '').replace(/^J-/, '').replace(/^REQ-/, '').trim();
    if (rawId && rawId.length >= 5 && subStr.includes(rawId.toLowerCase())) {
      return {
        reqId: rawId,
        title: j.title || j.positionTitle || 'Open Requisition',
        client: j.client || j.customer || 'Direct Client',
        confidence: 'High',
        reason: `Subject references Req #${rawId}`
      };
    }
  }

  // 2. Strong title token overlap
  const subTokens = new Set(tokenizeTitle(subject));
  const skillTokens = new Set((candidateSkills || []).map((s) => String(s).toLowerCase()));
  if (subTokens.size === 0) return null;

  let best = null;
  let bestScore = 0;

  for (const j of openJobs) {
    if (!j) continue;
    const rawId = String(j.id || j.reqId || '').replace(/^J-/, '').replace(/^REQ-/, '').trim();
    const title = String(j.title || j.positionTitle || '');
    const titleTokens = Array.from(new Set(tokenizeTitle(title)));
    if (titleTokens.length === 0) continue;

    let hits = 0;
    for (const tk of titleTokens) {
      if (subTokens.has(tk)) hits++;
    }
    if (hits < 2 && titleTokens.length >= 2) continue;

    const overlapRatio = hits / titleTokens.length;
    if (overlapRatio < 0.6) continue;

    // Slight boost if candidate skills match job skills
    let skillBoost = 0;
    const jobSkills = Array.isArray(j.skills) ? j.skills : [];
    for (const js of jobSkills) {
      if (skillTokens.has(String(js).toLowerCase())) skillBoost += 0.03;
    }

    const total = overlapRatio + Math.min(0.15, skillBoost);
    if (total > bestScore) {
      bestScore = total;
      best = {
        reqId: rawId,
        title,
        client: j.client || j.customer || 'Direct Client',
        confidence: overlapRatio >= 0.85 ? 'High' : 'Medium',
        reason: `Subject matches ${hits}/${titleTokens.length} title keywords`
      };
    }
  }

  return best;
}

/**
 * Parse numeric years from strings like "8+ Years", "6 years", or numbers.
 */
export function parseYearsNumber(expStr = '') {
  const m = String(expStr || '').match(/(\d{1,2}(?:\.\d)?)/);
  return m ? parseFloat(m[1]) : 0;
}

/**
 * Check if header text matches a user search query (token AND match, case-insensitive).
 */
export function matchesKeywordTokens(haystack = '', keyword = '') {
  const kw = String(keyword || '').trim().toLowerCase();
  if (!kw) return true;
  const hay = String(haystack || '').toLowerCase();
  const tokens = kw.split(/[\s,;|]+/).map((t) => t.trim()).filter((t) => t.length >= 2);
  if (tokens.length === 0) return true;
  // Treat comma/OR separated queries gently: match if phrase matches OR at least all tokens for short phrases
  if (hay.includes(kw)) return true;
  if (/\bor\b/i.test(keyword)) {
    const orParts = keyword.toLowerCase().split(/\bor\b/).map((p) => p.trim()).filter(Boolean);
    return orParts.some((p) => hay.includes(p));
  }
  return tokens.every((tk) => hay.includes(tk));
}

/**
 * Filter out obvious non-resume system/security/billing emails before wasting an IMAP BODY fetch.
 */
export function isObviousNoiseEmail(subject = '', senderEmail = '') {
  const sub = String(subject || '').toLowerCase();
  const from = String(senderEmail || '').toLowerCase();

  if (
    /^(no-?reply|noreply|mailer-daemon|postmaster|security|alerts?|notifications?|billing|invoices?)@/i.test(from)
  ) {
    return true;
  }

  if (
    /one-time (passcode|password|code)|\botp\b|verification code|security alert|password reset|sign-in attempt|invoice #|payment receipt|unsubscribe|delivery status notification|undeliverable|out of office|automatic reply|webinar invite|zoom meeting|calendar invitation/i.test(sub)
  ) {
    return true;
  }

  return false;
}

/**
 * Stage 1 Instant Batch Ranking using the authoritative local deterministic matching engine.
 * Zero LLM cost, fast across 50-500 candidates, enriches rows with cross-vendor duplicate flags.
 */
export function rankBatchCandidates({ candidates = [], job = {}, evaluateCandidateFn, existingStore = [] }) {
  if (typeof evaluateCandidateFn !== 'function') {
    throw new Error('evaluateCandidateFn is required');
  }

  const dupFlags = detectCrossVendorDuplicates(candidates, existingStore);

  const enriched = candidates.map((cand, idx) => {
    const evalRes = evaluateCandidateFn(cand, job) || {};
    const skillsTable = Array.isArray(evalRes.skillsMatchTable) ? evalRes.skillsMatchTable : [];

    const matchingSkills = Array.isArray(evalRes.requiredSkills?.matched)
      ? evalRes.requiredSkills.matched
      : skillsTable.filter((r) => r.evidenceStatus === 'DIRECT MATCH' || r.evidenceStatus === 'STRONG EQUIVALENT').map((r) => r.requirement);

    const partialSkills = Array.isArray(evalRes.requiredSkills?.partiallyMatched)
      ? evalRes.requiredSkills.partiallyMatched
      : skillsTable.filter((r) => r.evidenceStatus === 'PARTIAL MATCH').map((r) => r.requirement);

    const missingSkills = Array.isArray(evalRes.requiredSkills?.notDemonstrated)
      ? evalRes.requiredSkills.notDemonstrated
      : skillsTable.filter((r) => r.evidenceStatus === 'NOT DEMONSTRATED').map((r) => r.requirement);

    const score = typeof evalRes.score === 'number' && Number.isFinite(evalRes.score)
      ? Math.max(0, Math.min(100, Math.round(evalRes.score)))
      : 0;

    const resumeText = String(cand.resumeText || cand.resume_text || cand.documents?.resume?.resumeText || '');
    const skillsList = Array.isArray(cand.skills) ? cand.skills : [];
    const expStr = cand.experience || evalRes.experienceAndCertifications?.relevantYears || 'Not Specified';

    return {
      itemId: String(cand.itemId || cand.id || cand.candidate_id || `row-${idx}`),
      candidateId: cand.id || cand.candidate_id || null,
      name: cand.name || 'Candidate',
      email: cand.email || '',
      phone: cand.phone || '',
      vendorEmail: cand.vendorEmail || '',
      vendorName: cand.vendorName || '',
      role: cand.role || cand.title || 'IT Specialist',
      location: cand.location || 'Not Specified',
      visaStatus: cand.visaStatus || 'Not Specified',
      experience: expStr,
      experienceYears: parseYearsNumber(expStr),
      date: cand.date || cand.createdAt || null,
      folder: cand.folder || null,
      isSpamRecovery: Boolean(cand.isSpamRecovery),
      subject: cand.subject || '',
      attachmentName: cand.attachmentName || cand.file?.original_name || null,
      resumeHash: cand.resumeHash || '',
      resumeTextLength: resumeText.length,
      needsManualReview: Boolean(cand.needsManualReview || resumeText.length < 80),
      skills: skillsList,
      score,
      fitCategory: evalRes.fitCategory || (score >= 85 ? 'Strong Fit' : score >= 70 ? 'Good Fit' : score >= 50 ? 'Partial Fit' : 'Weak Fit'),
      verdict: evalRes.verdict || evalRes.fitCategory || 'Evaluated',
      color: evalRes.color || (score >= 85 ? '#059669' : score >= 70 ? '#2563EB' : score >= 50 ? '#D97706' : '#DC2626'),
      recommendation: evalRes.recommendation || 'Hold for Verification',
      recommendationExplanation: evalRes.recommendationExplanation || evalRes.reasoning || '',
      eligibilityStatus: evalRes.eligibilityStatus || 'Listed Location — Verification Pending',
      eligibilityNotes: evalRes.eligibilityNotes || '',
      isHardFailure: Boolean(evalRes.isHardFailure),
      matchingSkills,
      partialSkills,
      missingSkills,
      skillsMatchTable: skillsTable,
      requiredSkills: evalRes.requiredSkills || { matched: matchingSkills, partiallyMatched: partialSkills, notDemonstrated: missingSkills, unverified: [] },
      preferredSkills: evalRes.preferredSkills || { matched: [], gaps: [] },
      strengths: Array.isArray(evalRes.strengths) ? evalRes.strengths : [],
      gaps: Array.isArray(evalRes.gaps) ? evalRes.gaps : [],
      interviewQuestions: Array.isArray(evalRes.interviewQuestions) ? evalRes.interviewQuestions : [],
      aiEnriched: false,
      source: evalRes.source || 'deterministic_engine',
      duplicateInfo: dupFlags[idx] || {
        duplicateGroupId: null,
        duplicateCount: 1,
        isDuplicateInBatch: false,
        duplicateVendors: [],
        alreadyInDb: false,
        existingCandidateId: null
      }
    };
  });

  // Sort by highest score first, breaking ties by non-hard-failure and resume completeness
  enriched.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.isHardFailure !== b.isHardFailure) return a.isHardFailure ? 1 : -1;
    return b.resumeTextLength - a.resumeTextLength;
  });

  return enriched;
}
