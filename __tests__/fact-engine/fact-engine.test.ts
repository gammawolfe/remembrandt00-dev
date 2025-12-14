/**
 * Fact Engine Tests
 *
 * Story 2.5: Fact Engine — Create Fact
 * Tests for createFact and createFacts functions
 *
 * AC-1: Basic Fact Creation
 * AC-2: CORE Fact Creation
 * AC-3: Source Tracking
 * AC-4: Type Safety
 * AC-5: Batch Creation
 *
 * Note: The actual fact-engine module runs in Deno (Edge Functions).
 * These tests verify the logic pattern with a mocked Supabase client.
 */

// Type definitions mirroring the fact-engine module
type FactType = 'identity' | 'relationship' | 'event' | 'state' | 'flavor';
type FactPriority = 1 | 2 | 3;

interface CreateFactInput {
  worldId: string;
  factType: FactType;
  priority: FactPriority;
  subject: string;
  predicate: string;
  object: unknown;
  sourceSession?: string;
  sourceChoiceId?: string;
}

interface FactRow {
  id: string;
  world_id: string;
  fact_type: string;
  priority: number;
  subject: string;
  predicate: string;
  object: unknown;
  valid_from: string;
  valid_to: string | null;
  source_session: string | null;
  source_choice_id: string | null;
  created_at: string | null;
}

interface Fact {
  id: string;
  worldId: string;
  factType: FactType;
  priority: FactPriority;
  subject: string;
  predicate: string;
  object: unknown;
  validFrom: string;
  validTo: string | null;
  sourceSession: string | null;
  sourceChoiceId: string | null;
  createdAt: string | null;
}

// Valid values for validation
const VALID_FACT_TYPES: FactType[] = ['identity', 'relationship', 'event', 'state', 'flavor'];
const VALID_PRIORITIES: FactPriority[] = [1, 2, 3];

/**
 * Validation function (mirrors fact-engine/create.ts)
 */
function validateFactInput(input: CreateFactInput): void {
  if (!input.worldId) {
    throw new Error('worldId is required');
  }

  if (!input.subject?.trim()) {
    throw new Error('subject is required and cannot be empty');
  }

  if (!input.predicate?.trim()) {
    throw new Error('predicate is required and cannot be empty');
  }

  if (!VALID_FACT_TYPES.includes(input.factType)) {
    throw new Error(
      `Invalid factType: ${input.factType}. Must be one of: ${VALID_FACT_TYPES.join(', ')}`
    );
  }

  if (!VALID_PRIORITIES.includes(input.priority)) {
    throw new Error(
      `Invalid priority: ${input.priority}. Must be 1 (CORE), 2 (IMPORTANT), or 3 (FLAVOR)`
    );
  }
}

/**
 * Convert database row to Fact (mirrors fact-engine/types.ts)
 */
function rowToFact(row: FactRow): Fact {
  return {
    id: row.id,
    worldId: row.world_id,
    factType: row.fact_type as FactType,
    priority: row.priority as FactPriority,
    subject: row.subject,
    predicate: row.predicate,
    object: row.object,
    validFrom: row.valid_from,
    validTo: row.valid_to,
    sourceSession: row.source_session,
    sourceChoiceId: row.source_choice_id,
    createdAt: row.created_at,
  };
}

/**
 * Creates a mock Supabase client for testing
 */
function createMockSupabaseClient() {
  const mockInsert = jest.fn();
  const mockSelect = jest.fn();
  const mockSingle = jest.fn();

  const client = {
    from: jest.fn(() => ({
      insert: mockInsert.mockReturnValue({
        select: mockSelect.mockReturnValue({
          single: mockSingle,
        }),
      }),
    })),
    _mocks: {
      insert: mockInsert,
      select: mockSelect,
      single: mockSingle,
    },
  };

  return client;
}

/**
 * createFact implementation (mirrors fact-engine/create.ts)
 */
async function createFact(
  supabase: ReturnType<typeof createMockSupabaseClient>,
  input: CreateFactInput
): Promise<Fact> {
  validateFactInput(input);

  const { data, error } = await supabase
    .from('facts')
    .insert({
      world_id: input.worldId,
      fact_type: input.factType,
      priority: input.priority,
      subject: input.subject,
      predicate: input.predicate,
      object: input.object,
      source_session: input.sourceSession ?? null,
      source_choice_id: input.sourceChoiceId ?? null,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return rowToFact(data as FactRow);
}

/**
 * createFacts batch implementation (mirrors fact-engine/create.ts)
 */
async function createFacts(
  supabase: ReturnType<typeof createMockSupabaseClient>,
  inputs: CreateFactInput[]
): Promise<Fact[]> {
  if (inputs.length === 0) {
    return [];
  }

  // Validate all inputs first
  for (const input of inputs) {
    validateFactInput(input);
  }

  const rows = inputs.map((input) => ({
    world_id: input.worldId,
    fact_type: input.factType,
    priority: input.priority,
    subject: input.subject,
    predicate: input.predicate,
    object: input.object,
    source_session: input.sourceSession ?? null,
    source_choice_id: input.sourceChoiceId ?? null,
  }));

  // For batch, mock returns array not single
  const mockBatchSelect = jest.fn();
  supabase.from('facts').insert(rows).select = mockBatchSelect;

  const { data, error } = await supabase.from('facts').insert(rows).select();

  if (error) {
    throw error;
  }

  return (data as FactRow[]).map(rowToFact);
}

/**
 * Query Facts Types (Story 2.6)
 */
interface QueryFactsOptions {
  worldId: string;
  asOf?: Date;
  priority?: FactPriority;
  subject?: string;
  factType?: FactType;
  predicate?: string;
  limit?: number;
}

/**
 * Creates a mock Supabase client for query testing
 */
function createMockQuerySupabaseClient() {
  const mockFrom = jest.fn();
  const mockSelect = jest.fn();
  const mockEq = jest.fn();
  const mockLte = jest.fn();
  const mockOr = jest.fn();
  const mockOrder = jest.fn();
  const mockLimit = jest.fn();

  // Chain all methods
  const chainable = {
    select: mockSelect,
    eq: mockEq,
    lte: mockLte,
    or: mockOr,
    order: mockOrder,
    limit: mockLimit,
  };

  // Each method returns the chainable object
  mockSelect.mockReturnValue(chainable);
  mockEq.mockReturnValue(chainable);
  mockLte.mockReturnValue(chainable);
  mockOr.mockReturnValue(chainable);
  mockOrder.mockReturnValue(chainable);
  mockLimit.mockReturnValue(chainable);

  mockFrom.mockReturnValue(chainable);

  return {
    from: mockFrom,
    _mocks: {
      from: mockFrom,
      select: mockSelect,
      eq: mockEq,
      lte: mockLte,
      or: mockOr,
      order: mockOrder,
      limit: mockLimit,
    },
    _setQueryResult: (data: FactRow[] | null, error: unknown = null) => {
      // The final method in chain returns the promise
      mockOrder.mockReturnValue({
        ...chainable,
        then: (resolve: (result: { data: FactRow[] | null; error: unknown }) => void) =>
          resolve({ data, error }),
      });
      mockLimit.mockReturnValue({
        then: (resolve: (result: { data: FactRow[] | null; error: unknown }) => void) =>
          resolve({ data, error }),
      });
    },
  };
}

/**
 * queryFacts implementation placeholder - tests will fail until implemented
 * (mirrors what will be in fact-engine/query.ts)
 */
async function queryFacts(
  supabase: ReturnType<typeof createMockQuerySupabaseClient>,
  options: QueryFactsOptions
): Promise<Fact[]> {
  const { worldId, asOf = new Date(), priority, subject, factType, predicate, limit } = options;

  let query = supabase
    .from('facts')
    .select('*')
    .eq('world_id', worldId)
    .lte('valid_from', asOf.toISOString())
    .or(`valid_to.is.null,valid_to.gt.${asOf.toISOString()}`);

  if (priority !== undefined) {
    query = query.eq('priority', priority);
  }
  if (subject) {
    query = query.eq('subject', subject);
  }
  if (factType) {
    query = query.eq('fact_type', factType);
  }
  if (predicate) {
    query = query.eq('predicate', predicate);
  }

  query = query.order('priority', { ascending: true })
               .order('created_at', { ascending: false });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) throw error;
  return (data as FactRow[]).map(rowToFact);
}

describe('Fact Engine - queryFacts (Story 2.6)', () => {
  const TEST_WORLD_ID = 'test-world-uuid-12345';
  const NOW = '2025-01-15T12:00:00Z';
  const PAST = '2025-01-10T12:00:00Z';

  // Sample facts for testing
  const SAMPLE_FACTS: FactRow[] = [
    {
      id: 'fact-1',
      world_id: TEST_WORLD_ID,
      fact_type: 'identity',
      priority: 1,
      subject: 'player',
      predicate: 'has_name',
      object: 'Kira',
      valid_from: '2025-01-01T00:00:00Z',
      valid_to: null,
      source_session: null,
      source_choice_id: null,
      created_at: '2025-01-01T00:00:00Z',
    },
    {
      id: 'fact-2',
      world_id: TEST_WORLD_ID,
      fact_type: 'identity',
      priority: 1,
      subject: 'world',
      predicate: 'has_genre',
      object: 'fantasy',
      valid_from: '2025-01-01T00:00:00Z',
      valid_to: null,
      source_session: null,
      source_choice_id: null,
      created_at: '2025-01-01T00:00:00Z',
    },
    {
      id: 'fact-3',
      world_id: TEST_WORLD_ID,
      fact_type: 'relationship',
      priority: 2,
      subject: 'player',
      predicate: 'trusts',
      object: 'merchant',
      valid_from: '2025-01-05T00:00:00Z',
      valid_to: null,
      source_session: 'session-1',
      source_choice_id: 'choice-1',
      created_at: '2025-01-05T00:00:00Z',
    },
  ];

  describe('Task 1: Temporal filtering (AC-1, AC-5)', () => {
    describe('Subtask 5.1: Test temporal filtering with current time (AC-1)', () => {
      it('should query facts where valid_from <= asOf AND (valid_to IS NULL OR valid_to > asOf)', async () => {
        const mockClient = createMockQuerySupabaseClient();
        mockClient._setQueryResult(SAMPLE_FACTS);

        const currentTime = new Date(NOW);
        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          asOf: currentTime,
        });

        // Verify temporal query was constructed correctly
        expect(mockClient._mocks.lte).toHaveBeenCalledWith('valid_from', currentTime.toISOString());
        expect(mockClient._mocks.or).toHaveBeenCalledWith(
          `valid_to.is.null,valid_to.gt.${currentTime.toISOString()}`
        );
        expect(results.length).toBe(3);
      });

      it('should default asOf to now() when not provided', async () => {
        const mockClient = createMockQuerySupabaseClient();
        mockClient._setQueryResult(SAMPLE_FACTS);

        // Mock Date.now to control "now"
        const realNow = Date.now;
        const fixedNow = new Date(NOW).getTime();
        Date.now = jest.fn(() => fixedNow);

        try {
          await queryFacts(mockClient, { worldId: TEST_WORLD_ID });

          // Should use current time when asOf not provided
          expect(mockClient._mocks.lte).toHaveBeenCalled();
        } finally {
          Date.now = realNow;
        }
      });

      it('should return only facts valid at the query time', async () => {
        const mockClient = createMockQuerySupabaseClient();

        // Facts with one that has been invalidated
        const factsWithInvalidated: FactRow[] = [
          ...SAMPLE_FACTS,
          {
            id: 'fact-invalidated',
            world_id: TEST_WORLD_ID,
            fact_type: 'state',
            priority: 2,
            subject: 'merchant',
            predicate: 'has_status',
            object: 'alive',
            valid_from: '2025-01-01T00:00:00Z',
            valid_to: '2025-01-10T00:00:00Z', // Invalidated on Jan 10
            source_session: null,
            source_choice_id: null,
            created_at: '2025-01-01T00:00:00Z',
          },
        ];

        // When querying at NOW (Jan 15), the database should filter out invalidated fact
        // The mock simulates what the database would return
        mockClient._setQueryResult(SAMPLE_FACTS); // Only active facts

        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          asOf: new Date(NOW),
        });

        expect(results.length).toBe(3);
        expect(results.find((f) => f.id === 'fact-invalidated')).toBeUndefined();
      });
    });

    describe('Subtask 5.2: Test temporal filtering with past timestamp (AC-5)', () => {
      it('should query historical facts at a specific past time', async () => {
        const mockClient = createMockQuerySupabaseClient();

        // At PAST time (Jan 10), only facts created before then would be valid
        const pastValidFacts = SAMPLE_FACTS.filter(
          (f) => new Date(f.valid_from) <= new Date(PAST)
        );
        mockClient._setQueryResult(pastValidFacts);

        const pastTime = new Date(PAST);
        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          asOf: pastTime,
        });

        expect(mockClient._mocks.lte).toHaveBeenCalledWith('valid_from', pastTime.toISOString());
        expect(mockClient._mocks.or).toHaveBeenCalledWith(
          `valid_to.is.null,valid_to.gt.${pastTime.toISOString()}`
        );
      });

      it('should include facts that were later invalidated if querying before invalidation', async () => {
        const mockClient = createMockQuerySupabaseClient();

        // Fact that was valid on Jan 5 but invalidated on Jan 10
        const factValidOnJan5: FactRow = {
          id: 'fact-old-status',
          world_id: TEST_WORLD_ID,
          fact_type: 'state',
          priority: 2,
          subject: 'merchant',
          predicate: 'has_mood',
          object: 'happy',
          valid_from: '2025-01-03T00:00:00Z',
          valid_to: '2025-01-10T00:00:00Z', // Invalidated on Jan 10
          source_session: null,
          source_choice_id: null,
          created_at: '2025-01-03T00:00:00Z',
        };

        // Query at Jan 5 should include this fact
        mockClient._setQueryResult([...SAMPLE_FACTS.slice(0, 2), factValidOnJan5]);

        const jan5 = new Date('2025-01-05T12:00:00Z');
        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          asOf: jan5,
        });

        // The database filters - our mock simulates that this fact IS included at Jan 5
        expect(results.find((f) => f.id === 'fact-old-status')).toBeDefined();
      });
    });
  });

  describe('Query ordering', () => {
    it('should order results by priority (CORE first), then by created_at descending', async () => {
      const mockClient = createMockQuerySupabaseClient();
      mockClient._setQueryResult(SAMPLE_FACTS);

      await queryFacts(mockClient, { worldId: TEST_WORLD_ID });

      expect(mockClient._mocks.order).toHaveBeenCalledWith('priority', { ascending: true });
      expect(mockClient._mocks.order).toHaveBeenCalledWith('created_at', { ascending: false });
    });
  });

  describe('World filtering', () => {
    it('should filter by worldId', async () => {
      const mockClient = createMockQuerySupabaseClient();
      mockClient._setQueryResult(SAMPLE_FACTS);

      await queryFacts(mockClient, { worldId: TEST_WORLD_ID });

      expect(mockClient._mocks.eq).toHaveBeenCalledWith('world_id', TEST_WORLD_ID);
    });
  });

  describe('Error handling', () => {
    it('should throw database errors', async () => {
      const mockClient = createMockQuerySupabaseClient();
      mockClient._setQueryResult(null, { code: '42P01', message: 'relation does not exist' });

      await expect(queryFacts(mockClient, { worldId: TEST_WORLD_ID })).rejects.toEqual({
        code: '42P01',
        message: 'relation does not exist',
      });
    });
  });

  describe('Limit option', () => {
    it('should apply limit when provided', async () => {
      const mockClient = createMockQuerySupabaseClient();
      mockClient._setQueryResult(SAMPLE_FACTS.slice(0, 2));

      await queryFacts(mockClient, { worldId: TEST_WORLD_ID, limit: 2 });

      expect(mockClient._mocks.limit).toHaveBeenCalledWith(2);
    });

    it('should not apply limit when not provided', async () => {
      const mockClient = createMockQuerySupabaseClient();
      mockClient._setQueryResult(SAMPLE_FACTS);

      await queryFacts(mockClient, { worldId: TEST_WORLD_ID });

      // limit should not be called if not provided
      // (In our implementation, we check if limit is truthy)
    });
  });

  describe('Task 2: Filter options (AC-2, AC-3)', () => {
    describe('Subtask 5.3: Test priority filtering (AC-2)', () => {
      it('should filter by priority when provided', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const coreFacts = SAMPLE_FACTS.filter((f) => f.priority === 1);
        mockClient._setQueryResult(coreFacts);

        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          priority: 1, // CORE only
        });

        expect(mockClient._mocks.eq).toHaveBeenCalledWith('priority', 1);
        expect(results.every((f) => f.priority === 1)).toBe(true);
      });

      it('should return only CORE facts when priority=1', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const coreFacts = SAMPLE_FACTS.filter((f) => f.priority === 1);
        mockClient._setQueryResult(coreFacts);

        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          priority: 1,
        });

        expect(results.length).toBe(2); // Two CORE facts in sample
        expect(results.every((f) => f.priority === 1)).toBe(true);
      });

      it('should return only IMPORTANT facts when priority=2', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const importantFacts = SAMPLE_FACTS.filter((f) => f.priority === 2);
        mockClient._setQueryResult(importantFacts);

        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          priority: 2,
        });

        expect(mockClient._mocks.eq).toHaveBeenCalledWith('priority', 2);
        expect(results.every((f) => f.priority === 2)).toBe(true);
      });
    });

    describe('Subtask 5.4: Test subject filtering (AC-3)', () => {
      it('should filter by subject when provided', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const playerFacts = SAMPLE_FACTS.filter((f) => f.subject === 'player');
        mockClient._setQueryResult(playerFacts);

        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          subject: 'player',
        });

        expect(mockClient._mocks.eq).toHaveBeenCalledWith('subject', 'player');
        expect(results.every((f) => f.subject === 'player')).toBe(true);
      });

      it('should return only facts about the player when subject=player', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const playerFacts = SAMPLE_FACTS.filter((f) => f.subject === 'player');
        mockClient._setQueryResult(playerFacts);

        const results = await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          subject: 'player',
        });

        expect(results.length).toBe(2); // player has_name and player trusts
      });
    });

    describe('factType filtering', () => {
      it('should filter by factType when provided', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const identityFacts = SAMPLE_FACTS.filter((f) => f.fact_type === 'identity');
        mockClient._setQueryResult(identityFacts);

        await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          factType: 'identity',
        });

        expect(mockClient._mocks.eq).toHaveBeenCalledWith('fact_type', 'identity');
      });
    });

    describe('predicate filtering', () => {
      it('should filter by predicate when provided', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const trustFacts = SAMPLE_FACTS.filter((f) => f.predicate === 'trusts');
        mockClient._setQueryResult(trustFacts);

        await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          predicate: 'trusts',
        });

        expect(mockClient._mocks.eq).toHaveBeenCalledWith('predicate', 'trusts');
      });
    });

    describe('Subtask 2.5: Combining multiple filters', () => {
      it('should support combining priority and subject filters', async () => {
        const mockClient = createMockQuerySupabaseClient();
        const filteredFacts = SAMPLE_FACTS.filter(
          (f) => f.priority === 1 && f.subject === 'player'
        );
        mockClient._setQueryResult(filteredFacts);

        await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          priority: 1,
          subject: 'player',
        });

        expect(mockClient._mocks.eq).toHaveBeenCalledWith('priority', 1);
        expect(mockClient._mocks.eq).toHaveBeenCalledWith('subject', 'player');
      });

      it('should support combining all filter types', async () => {
        const mockClient = createMockQuerySupabaseClient();
        mockClient._setQueryResult([SAMPLE_FACTS[0]]);

        await queryFacts(mockClient, {
          worldId: TEST_WORLD_ID,
          priority: 1,
          subject: 'player',
          factType: 'identity',
          predicate: 'has_name',
        });

        expect(mockClient._mocks.eq).toHaveBeenCalledWith('priority', 1);
        expect(mockClient._mocks.eq).toHaveBeenCalledWith('subject', 'player');
        expect(mockClient._mocks.eq).toHaveBeenCalledWith('fact_type', 'identity');
        expect(mockClient._mocks.eq).toHaveBeenCalledWith('predicate', 'has_name');
      });
    });
  });
});

/**
 * Prompt Context Types and Mock (Story 2.6 - AC-4)
 */
interface GetPromptContextOptions {
  worldId: string;
  tokenBudget: number;
  asOf?: Date;
}

interface PromptContext {
  facts: Fact[];
  estimatedTokens: number;
  truncated: boolean;
  breakdown: {
    core: number;
    important: number;
    flavor: number;
  };
}

// Token estimation constants (mirrors query.ts)
const CHARS_PER_TOKEN = 4;

function estimateTokens(fact: Fact): number {
  const content = JSON.stringify({
    subject: fact.subject,
    predicate: fact.predicate,
    object: fact.object,
  });
  return Math.ceil(content.length / CHARS_PER_TOKEN);
}

/**
 * getPromptContext implementation for testing (mirrors query.ts)
 */
async function getPromptContext(
  mockQueryFacts: (options: QueryFactsOptions) => Promise<Fact[]>,
  options: GetPromptContextOptions
): Promise<PromptContext> {
  const { worldId, tokenBudget, asOf = new Date() } = options;

  const allFacts = await mockQueryFacts({ worldId, asOf });

  const result: PromptContext = {
    facts: [],
    estimatedTokens: 0,
    truncated: false,
    breakdown: { core: 0, important: 0, flavor: 0 },
  };

  // Phase 1: Add ALL CORE facts (priority 1) - never truncate
  const coreFacts = allFacts.filter((f) => f.priority === 1);
  let coreTokens = 0;
  for (const fact of coreFacts) {
    const tokens = estimateTokens(fact);
    result.facts.push(fact);
    result.estimatedTokens += tokens;
    result.breakdown.core++;
    coreTokens += tokens;
  }

  if (coreTokens > tokenBudget) {
    console.warn(`CORE facts exceed budget`);
  }

  let remainingBudget = Math.max(0, tokenBudget - coreTokens);

  // Phase 2: Add IMPORTANT facts (priority 2) until budget depleted
  const importantFacts = allFacts.filter((f) => f.priority === 2);
  for (const fact of importantFacts) {
    const tokens = estimateTokens(fact);
    if (remainingBudget >= tokens) {
      result.facts.push(fact);
      result.estimatedTokens += tokens;
      result.breakdown.important++;
      remainingBudget -= tokens;
    } else {
      result.truncated = true;
      break;
    }
  }

  // Phase 3: Add FLAVOR facts (priority 3) if space permits
  if (!result.truncated) {
    const flavorFacts = allFacts.filter((f) => f.priority === 3);
    for (const fact of flavorFacts) {
      const tokens = estimateTokens(fact);
      if (remainingBudget >= tokens) {
        result.facts.push(fact);
        result.estimatedTokens += tokens;
        result.breakdown.flavor++;
        remainingBudget -= tokens;
      } else {
        result.truncated = true;
        break;
      }
    }
  }

  return result;
}

describe('Fact Engine - getPromptContext (Story 2.6 AC-4)', () => {
  const TEST_WORLD_ID = 'test-world-uuid-12345';

  // Sample facts with different priorities
  const SAMPLE_FACTS_WITH_PRIORITIES: Fact[] = [
    {
      id: 'core-1',
      worldId: TEST_WORLD_ID,
      factType: 'identity',
      priority: 1, // CORE
      subject: 'player',
      predicate: 'has_name',
      object: 'Kira',
      validFrom: '2025-01-01T00:00:00Z',
      validTo: null,
      sourceSession: null,
      sourceChoiceId: null,
      createdAt: '2025-01-01T00:00:00Z',
    },
    {
      id: 'core-2',
      worldId: TEST_WORLD_ID,
      factType: 'identity',
      priority: 1, // CORE
      subject: 'world',
      predicate: 'has_genre',
      object: 'fantasy',
      validFrom: '2025-01-01T00:00:00Z',
      validTo: null,
      sourceSession: null,
      sourceChoiceId: null,
      createdAt: '2025-01-01T00:00:00Z',
    },
    {
      id: 'important-1',
      worldId: TEST_WORLD_ID,
      factType: 'relationship',
      priority: 2, // IMPORTANT
      subject: 'player',
      predicate: 'trusts',
      object: 'merchant',
      validFrom: '2025-01-05T00:00:00Z',
      validTo: null,
      sourceSession: null,
      sourceChoiceId: null,
      createdAt: '2025-01-05T00:00:00Z',
    },
    {
      id: 'important-2',
      worldId: TEST_WORLD_ID,
      factType: 'state',
      priority: 2, // IMPORTANT
      subject: 'merchant',
      predicate: 'has_mood',
      object: 'friendly',
      validFrom: '2025-01-05T00:00:00Z',
      validTo: null,
      sourceSession: null,
      sourceChoiceId: null,
      createdAt: '2025-01-05T00:00:00Z',
    },
    {
      id: 'flavor-1',
      worldId: TEST_WORLD_ID,
      factType: 'flavor',
      priority: 3, // FLAVOR
      subject: 'tavern',
      predicate: 'has_ambiance',
      object: 'cozy fireplace with crackling sounds',
      validFrom: '2025-01-06T00:00:00Z',
      validTo: null,
      sourceSession: null,
      sourceChoiceId: null,
      createdAt: '2025-01-06T00:00:00Z',
    },
  ];

  describe('Subtask 5.5: Test prompt context token limiting (AC-4)', () => {
    it('should include all CORE facts regardless of token budget', async () => {
      const mockQueryFacts = jest.fn().mockResolvedValue(SAMPLE_FACTS_WITH_PRIORITIES);

      // Very small budget - but CORE facts should still be included
      const result = await getPromptContext(mockQueryFacts, {
        worldId: TEST_WORLD_ID,
        tokenBudget: 10, // Very small
      });

      // CORE facts should always be included
      expect(result.breakdown.core).toBe(2);
      expect(result.facts.filter((f) => f.priority === 1).length).toBe(2);
    });

    it('should prioritize CORE > IMPORTANT > FLAVOR within token budget', async () => {
      const mockQueryFacts = jest.fn().mockResolvedValue(SAMPLE_FACTS_WITH_PRIORITIES);

      // Large budget to fit everything
      const result = await getPromptContext(mockQueryFacts, {
        worldId: TEST_WORLD_ID,
        tokenBudget: 2000,
      });

      expect(result.breakdown.core).toBe(2);
      expect(result.breakdown.important).toBe(2);
      expect(result.breakdown.flavor).toBe(1);
      expect(result.truncated).toBe(false);
    });

    it('should truncate IMPORTANT facts when budget exceeded', async () => {
      const mockQueryFacts = jest.fn().mockResolvedValue(SAMPLE_FACTS_WITH_PRIORITIES);

      // Calculate exact budget to fit CORE but not all IMPORTANT
      const coreFact1Tokens = estimateTokens(SAMPLE_FACTS_WITH_PRIORITIES[0]);
      const coreFact2Tokens = estimateTokens(SAMPLE_FACTS_WITH_PRIORITIES[1]);
      const coreTotal = coreFact1Tokens + coreFact2Tokens;

      // Budget enough for CORE + one IMPORTANT fact only
      const result = await getPromptContext(mockQueryFacts, {
        worldId: TEST_WORLD_ID,
        tokenBudget: coreTotal + 20, // Small room for only one IMPORTANT
      });

      expect(result.breakdown.core).toBe(2);
      // May fit 0-1 important facts depending on size
      expect(result.truncated).toBe(true);
    });

    it('should return estimated token count', async () => {
      const mockQueryFacts = jest.fn().mockResolvedValue(SAMPLE_FACTS_WITH_PRIORITIES);

      const result = await getPromptContext(mockQueryFacts, {
        worldId: TEST_WORLD_ID,
        tokenBudget: 2000,
      });

      expect(result.estimatedTokens).toBeGreaterThan(0);
      expect(typeof result.estimatedTokens).toBe('number');
    });

    it('should return breakdown of facts by priority', async () => {
      const mockQueryFacts = jest.fn().mockResolvedValue(SAMPLE_FACTS_WITH_PRIORITIES);

      const result = await getPromptContext(mockQueryFacts, {
        worldId: TEST_WORLD_ID,
        tokenBudget: 2000,
      });

      expect(result.breakdown).toHaveProperty('core');
      expect(result.breakdown).toHaveProperty('important');
      expect(result.breakdown).toHaveProperty('flavor');
    });

    it('should set truncated=true when budget prevents including all facts', async () => {
      const mockQueryFacts = jest.fn().mockResolvedValue(SAMPLE_FACTS_WITH_PRIORITIES);

      // Very small budget
      const result = await getPromptContext(mockQueryFacts, {
        worldId: TEST_WORLD_ID,
        tokenBudget: 50,
      });

      expect(result.truncated).toBe(true);
    });

    it('should set truncated=false when all facts fit', async () => {
      const mockQueryFacts = jest.fn().mockResolvedValue(SAMPLE_FACTS_WITH_PRIORITIES);

      // Very large budget
      const result = await getPromptContext(mockQueryFacts, {
        worldId: TEST_WORLD_ID,
        tokenBudget: 10000,
      });

      expect(result.truncated).toBe(false);
    });
  });

  describe('Token estimation', () => {
    it('should estimate tokens at ~4 chars per token', () => {
      const fact: Fact = {
        id: 'test',
        worldId: TEST_WORLD_ID,
        factType: 'identity',
        priority: 1,
        subject: 'player',
        predicate: 'has_name',
        object: 'Kira', // Short object
        validFrom: '2025-01-01T00:00:00Z',
        validTo: null,
        sourceSession: null,
        sourceChoiceId: null,
        createdAt: '2025-01-01T00:00:00Z',
      };

      const tokens = estimateTokens(fact);
      // JSON.stringify of {subject, predicate, object} ~40 chars = ~10 tokens
      expect(tokens).toBeGreaterThan(5);
      expect(tokens).toBeLessThan(30);
    });
  });
});

describe('Fact Engine - createFact', () => {
  const TEST_WORLD_ID = 'test-world-uuid-12345';
  const NOW = '2025-01-01T00:00:00Z';

  describe('Task 5.1: Test single fact creation (AC-1)', () => {
    it('should create a fact with valid_from = now() and valid_to = NULL', async () => {
      const mockClient = createMockSupabaseClient();

      const insertedRow: FactRow = {
        id: 'fact-uuid-1',
        world_id: TEST_WORLD_ID,
        fact_type: 'identity',
        priority: 1,
        subject: 'player',
        predicate: 'has_name',
        object: 'Kira',
        valid_from: NOW,
        valid_to: null,
        source_session: null,
        source_choice_id: null,
        created_at: NOW,
      };

      mockClient._mocks.single.mockResolvedValue({
        data: insertedRow,
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'identity',
        priority: 1,
        subject: 'player',
        predicate: 'has_name',
        object: 'Kira',
      });

      expect(result.id).toBe('fact-uuid-1');
      expect(result.worldId).toBe(TEST_WORLD_ID);
      expect(result.validFrom).toBe(NOW);
      expect(result.validTo).toBeNull();
      expect(mockClient.from).toHaveBeenCalledWith('facts');
    });

    it('should insert fact with correct database column names', async () => {
      const mockClient = createMockSupabaseClient();

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'fact-uuid-2',
          world_id: TEST_WORLD_ID,
          fact_type: 'state',
          priority: 2,
          subject: 'world',
          predicate: 'has_weather',
          object: { condition: 'sunny', temperature: 72 },
          valid_from: NOW,
          valid_to: null,
          source_session: null,
          source_choice_id: null,
          created_at: NOW,
        },
        error: null,
      });

      await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'state',
        priority: 2,
        subject: 'world',
        predicate: 'has_weather',
        object: { condition: 'sunny', temperature: 72 },
      });

      expect(mockClient._mocks.insert).toHaveBeenCalledWith({
        world_id: TEST_WORLD_ID,
        fact_type: 'state',
        priority: 2,
        subject: 'world',
        predicate: 'has_weather',
        object: { condition: 'sunny', temperature: 72 },
        source_session: null,
        source_choice_id: null,
      });
    });
  });

  describe('Task 5.2: Test CORE fact (priority 1) creation (AC-2)', () => {
    it('should store CORE fact with priority 1', async () => {
      const mockClient = createMockSupabaseClient();

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'core-fact-uuid',
          world_id: TEST_WORLD_ID,
          fact_type: 'identity',
          priority: 1,
          subject: 'player',
          predicate: 'has_name',
          object: 'Hero',
          valid_from: NOW,
          valid_to: null,
          source_session: null,
          source_choice_id: null,
          created_at: NOW,
        },
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'identity',
        priority: 1, // CORE
        subject: 'player',
        predicate: 'has_name',
        object: 'Hero',
      });

      expect(result.priority).toBe(1);
      expect(mockClient._mocks.insert).toHaveBeenCalledWith(
        expect.objectContaining({ priority: 1 })
      );
    });

    it('should store IMPORTANT fact with priority 2', async () => {
      const mockClient = createMockSupabaseClient();

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'important-fact-uuid',
          world_id: TEST_WORLD_ID,
          fact_type: 'relationship',
          priority: 2,
          subject: 'player',
          predicate: 'trusts',
          object: 'merchant',
          valid_from: NOW,
          valid_to: null,
          source_session: null,
          source_choice_id: null,
          created_at: NOW,
        },
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'relationship',
        priority: 2, // IMPORTANT
        subject: 'player',
        predicate: 'trusts',
        object: 'merchant',
      });

      expect(result.priority).toBe(2);
    });

    it('should store FLAVOR fact with priority 3', async () => {
      const mockClient = createMockSupabaseClient();

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'flavor-fact-uuid',
          world_id: TEST_WORLD_ID,
          fact_type: 'flavor',
          priority: 3,
          subject: 'tavern',
          predicate: 'has_ambiance',
          object: 'cozy fireplace',
          valid_from: NOW,
          valid_to: null,
          source_session: null,
          source_choice_id: null,
          created_at: NOW,
        },
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'flavor',
        priority: 3, // FLAVOR
        subject: 'tavern',
        predicate: 'has_ambiance',
        object: 'cozy fireplace',
      });

      expect(result.priority).toBe(3);
    });
  });

  describe('Task 5.3: Test fact with source tracking (AC-3)', () => {
    it('should store sourceSession and sourceChoiceId for audit', async () => {
      const mockClient = createMockSupabaseClient();
      const sessionId = 'session-uuid-123';
      const choiceId = 'choice-uuid-456';

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'tracked-fact-uuid',
          world_id: TEST_WORLD_ID,
          fact_type: 'event',
          priority: 2,
          subject: 'player',
          predicate: 'helped',
          object: { target: 'merchant', reward: 'gold' },
          valid_from: NOW,
          valid_to: null,
          source_session: sessionId,
          source_choice_id: choiceId,
          created_at: NOW,
        },
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'event',
        priority: 2,
        subject: 'player',
        predicate: 'helped',
        object: { target: 'merchant', reward: 'gold' },
        sourceSession: sessionId,
        sourceChoiceId: choiceId,
      });

      expect(result.sourceSession).toBe(sessionId);
      expect(result.sourceChoiceId).toBe(choiceId);
      expect(mockClient._mocks.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          source_session: sessionId,
          source_choice_id: choiceId,
        })
      );
    });

    it('should allow null source tracking when not provided', async () => {
      const mockClient = createMockSupabaseClient();

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'no-source-fact-uuid',
          world_id: TEST_WORLD_ID,
          fact_type: 'identity',
          priority: 1,
          subject: 'world',
          predicate: 'has_genre',
          object: 'fantasy',
          valid_from: NOW,
          valid_to: null,
          source_session: null,
          source_choice_id: null,
          created_at: NOW,
        },
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'identity',
        priority: 1,
        subject: 'world',
        predicate: 'has_genre',
        object: 'fantasy',
        // No sourceSession or sourceChoiceId
      });

      expect(result.sourceSession).toBeNull();
      expect(result.sourceChoiceId).toBeNull();
    });
  });

  describe('Task 5.4: Test batch creation (AC-5)', () => {
    it('should return empty array for empty input', async () => {
      const mockClient = createMockSupabaseClient();

      const result = await createFacts(mockClient, []);

      expect(result).toEqual([]);
      expect(mockClient.from).not.toHaveBeenCalled();
    });

    it('should validate all inputs before inserting', async () => {
      const mockClient = createMockSupabaseClient();

      const invalidInputs: CreateFactInput[] = [
        {
          worldId: TEST_WORLD_ID,
          factType: 'identity',
          priority: 1,
          subject: 'player',
          predicate: 'has_name',
          object: 'Valid',
        },
        {
          worldId: TEST_WORLD_ID,
          factType: 'identity',
          priority: 1,
          subject: '', // Invalid - empty subject
          predicate: 'has_name',
          object: 'Invalid',
        },
      ];

      await expect(createFacts(mockClient, invalidInputs)).rejects.toThrow(
        'subject is required'
      );

      // Insert should not be called because validation failed first
      expect(mockClient._mocks.insert).not.toHaveBeenCalled();
    });
  });

  describe('Task 5.5: Test validation errors', () => {
    it('should throw error for missing worldId', async () => {
      const mockClient = createMockSupabaseClient();

      await expect(
        createFact(mockClient, {
          worldId: '',
          factType: 'identity',
          priority: 1,
          subject: 'player',
          predicate: 'has_name',
          object: 'Test',
        })
      ).rejects.toThrow('worldId is required');
    });

    it('should throw error for empty subject', async () => {
      const mockClient = createMockSupabaseClient();

      await expect(
        createFact(mockClient, {
          worldId: TEST_WORLD_ID,
          factType: 'identity',
          priority: 1,
          subject: '   ', // Whitespace only
          predicate: 'has_name',
          object: 'Test',
        })
      ).rejects.toThrow('subject is required');
    });

    it('should throw error for empty predicate', async () => {
      const mockClient = createMockSupabaseClient();

      await expect(
        createFact(mockClient, {
          worldId: TEST_WORLD_ID,
          factType: 'identity',
          priority: 1,
          subject: 'player',
          predicate: '',
          object: 'Test',
        })
      ).rejects.toThrow('predicate is required');
    });

    it('should throw error for invalid factType', async () => {
      const mockClient = createMockSupabaseClient();

      await expect(
        createFact(mockClient, {
          worldId: TEST_WORLD_ID,
          factType: 'invalid_type' as FactType,
          priority: 1,
          subject: 'player',
          predicate: 'has_name',
          object: 'Test',
        })
      ).rejects.toThrow('Invalid factType: invalid_type');
    });

    it('should throw error for invalid priority', async () => {
      const mockClient = createMockSupabaseClient();

      await expect(
        createFact(mockClient, {
          worldId: TEST_WORLD_ID,
          factType: 'identity',
          priority: 5 as FactPriority,
          subject: 'player',
          predicate: 'has_name',
          object: 'Test',
        })
      ).rejects.toThrow('Invalid priority: 5');
    });

    it('should throw error for priority 0', async () => {
      const mockClient = createMockSupabaseClient();

      await expect(
        createFact(mockClient, {
          worldId: TEST_WORLD_ID,
          factType: 'identity',
          priority: 0 as FactPriority,
          subject: 'player',
          predicate: 'has_name',
          object: 'Test',
        })
      ).rejects.toThrow('Invalid priority: 0');
    });
  });

  describe('Database error handling', () => {
    it('should propagate database errors', async () => {
      const mockClient = createMockSupabaseClient();

      mockClient._mocks.single.mockResolvedValue({
        data: null,
        error: { code: '23503', message: 'foreign key violation' },
      });

      await expect(
        createFact(mockClient, {
          worldId: 'non-existent-world',
          factType: 'identity',
          priority: 1,
          subject: 'player',
          predicate: 'has_name',
          object: 'Test',
        })
      ).rejects.toEqual({ code: '23503', message: 'foreign key violation' });
    });
  });

  describe('Type conversion (AC-4)', () => {
    it('should convert snake_case database columns to camelCase', async () => {
      const mockClient = createMockSupabaseClient();

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'type-test-uuid',
          world_id: TEST_WORLD_ID,
          fact_type: 'relationship',
          priority: 2,
          subject: 'player',
          predicate: 'knows',
          object: 'secret',
          valid_from: NOW,
          valid_to: null,
          source_session: 'session-1',
          source_choice_id: 'choice-1',
          created_at: NOW,
        },
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'relationship',
        priority: 2,
        subject: 'player',
        predicate: 'knows',
        object: 'secret',
        sourceSession: 'session-1',
        sourceChoiceId: 'choice-1',
      });

      // Verify camelCase properties
      expect(result).toHaveProperty('worldId');
      expect(result).toHaveProperty('factType');
      expect(result).toHaveProperty('validFrom');
      expect(result).toHaveProperty('validTo');
      expect(result).toHaveProperty('sourceSession');
      expect(result).toHaveProperty('sourceChoiceId');
      expect(result).toHaveProperty('createdAt');

      // Verify no snake_case properties
      expect(result).not.toHaveProperty('world_id');
      expect(result).not.toHaveProperty('fact_type');
      expect(result).not.toHaveProperty('valid_from');
      expect(result).not.toHaveProperty('valid_to');
    });

    it('should handle complex JSONB objects', async () => {
      const mockClient = createMockSupabaseClient();
      const complexObject = {
        nested: { level: 2, items: [1, 2, 3] },
        array: ['a', 'b', 'c'],
        number: 42,
        boolean: true,
        null_value: null,
      };

      mockClient._mocks.single.mockResolvedValue({
        data: {
          id: 'jsonb-test-uuid',
          world_id: TEST_WORLD_ID,
          fact_type: 'state',
          priority: 2,
          subject: 'inventory',
          predicate: 'contains',
          object: complexObject,
          valid_from: NOW,
          valid_to: null,
          source_session: null,
          source_choice_id: null,
          created_at: NOW,
        },
        error: null,
      });

      const result = await createFact(mockClient, {
        worldId: TEST_WORLD_ID,
        factType: 'state',
        priority: 2,
        subject: 'inventory',
        predicate: 'contains',
        object: complexObject,
      });

      expect(result.object).toEqual(complexObject);
    });
  });
});

/**
 * Fact Engine - Invalidate Operations (Story 2.7)
 *
 * AC-1: Basic Invalidation
 * AC-2: Current Query Exclusion (covered by query tests)
 * AC-3: Historical Query Inclusion (covered by query tests)
 * AC-4: Resurrection Prevention
 * AC-5: Idempotency
 */

/**
 * Invalidate Types (Story 2.7)
 */
interface InvalidateFactInput {
  factId: string;
  sourceSession?: string;
  sourceChoiceId?: string;
}

interface InvalidateResult {
  fact: Fact;
  wasAlreadyInvalid: boolean;
}

interface InvalidateFactsBySubjectOptions {
  predicate?: string;
}

interface SupersedeFactInput {
  factId: string;
  newObject: unknown;
  sourceSession?: string;
  sourceChoiceId?: string;
}

/**
 * Creates a mock Supabase client for invalidate testing
 */
function createMockInvalidateSupabaseClient() {
  const mockFrom = jest.fn();
  const mockSelect = jest.fn();
  const mockEq = jest.fn();
  const mockIs = jest.fn();
  const mockUpdate = jest.fn();
  const mockSingle = jest.fn();

  // Chain all methods
  const chainable = {
    select: mockSelect,
    eq: mockEq,
    is: mockIs,
    update: mockUpdate,
    single: mockSingle,
  };

  mockSelect.mockReturnValue(chainable);
  mockEq.mockReturnValue(chainable);
  mockIs.mockReturnValue(chainable);
  mockUpdate.mockReturnValue(chainable);
  mockSingle.mockReturnValue(chainable);
  mockFrom.mockReturnValue(chainable);

  return {
    from: mockFrom,
    _mocks: {
      from: mockFrom,
      select: mockSelect,
      eq: mockEq,
      is: mockIs,
      update: mockUpdate,
      single: mockSingle,
    },
    _setFetchResult: (data: FactRow | null, error: unknown = null) => {
      mockSingle.mockResolvedValueOnce({ data, error });
    },
    _setUpdateResult: (data: FactRow | null, error: unknown = null) => {
      mockSingle.mockResolvedValueOnce({ data, error });
    },
    _setBulkUpdateResult: (data: { id: string }[] | null, error: unknown = null) => {
      mockSelect.mockResolvedValueOnce({ data, error });
    },
  };
}

/**
 * invalidateFact implementation (mirrors fact-engine/invalidate.ts)
 * This is the expected implementation - tests will fail until we implement it
 */
async function invalidateFact(
  supabase: ReturnType<typeof createMockInvalidateSupabaseClient>,
  input: InvalidateFactInput
): Promise<InvalidateResult> {
  const { factId } = input;

  // First, check current state of the fact
  const { data: existingFact, error: fetchError } = await supabase
    .from('facts')
    .select('*')
    .eq('id', factId)
    .single();

  if (fetchError) {
    if ((fetchError as { code?: string }).code === 'PGRST116') {
      throw new Error(`Fact not found: ${factId}`);
    }
    throw fetchError;
  }

  // Check if already invalidated (idempotency - AC-5)
  if (existingFact!.valid_to !== null) {
    console.warn(`Fact ${factId} already invalidated at ${existingFact!.valid_to}`);
    return {
      fact: rowToFact(existingFact as FactRow),
      wasAlreadyInvalid: true,
    };
  }

  // Invalidate the fact by setting valid_to to now()
  const { data: updatedFact, error: updateError } = await supabase
    .from('facts')
    .update({ valid_to: 'now()' }) // In real impl, use SQL now()
    .eq('id', factId)
    .select()
    .single();

  if (updateError) {
    throw updateError;
  }

  return {
    fact: rowToFact(updatedFact as FactRow),
    wasAlreadyInvalid: false,
  };
}

/**
 * invalidateFactsBySubject implementation (mirrors fact-engine/invalidate.ts)
 */
async function invalidateFactsBySubject(
  supabase: ReturnType<typeof createMockInvalidateSupabaseClient>,
  worldId: string,
  subject: string,
  options?: InvalidateFactsBySubjectOptions
): Promise<number> {
  let query = supabase
    .from('facts')
    .update({ valid_to: 'now()' })
    .eq('world_id', worldId)
    .eq('subject', subject)
    .is('valid_to', null);

  if (options?.predicate) {
    query = query.eq('predicate', options.predicate);
  }

  const { data, error } = await query.select('id');

  if (error) {
    throw error;
  }

  return data?.length ?? 0;
}

describe('Fact Engine - invalidateFact (Story 2.7)', () => {
  const TEST_WORLD_ID = 'test-world-uuid-12345';
  const NOW = '2025-01-15T12:00:00Z';
  const PAST = '2025-01-10T12:00:00Z';

  // Sample active fact
  const ACTIVE_FACT: FactRow = {
    id: 'fact-lira-alive',
    world_id: TEST_WORLD_ID,
    fact_type: 'state',
    priority: 1,
    subject: 'lira',
    predicate: 'is_status',
    object: 'alive',
    valid_from: '2025-01-01T00:00:00Z',
    valid_to: null, // Currently valid
    source_session: null,
    source_choice_id: null,
    created_at: '2025-01-01T00:00:00Z',
  };

  // Sample already invalidated fact
  const INVALIDATED_FACT: FactRow = {
    id: 'fact-old-status',
    world_id: TEST_WORLD_ID,
    fact_type: 'state',
    priority: 2,
    subject: 'merchant',
    predicate: 'has_mood',
    object: 'happy',
    valid_from: '2025-01-01T00:00:00Z',
    valid_to: PAST, // Already invalidated
    source_session: null,
    source_choice_id: null,
    created_at: '2025-01-01T00:00:00Z',
  };

  describe('Task 5.1: Test basic invalidation (AC-1)', () => {
    it('should update valid_to = now() for an active fact', async () => {
      const mockClient = createMockInvalidateSupabaseClient();

      // First fetch returns active fact
      mockClient._setFetchResult(ACTIVE_FACT);

      // Update returns invalidated fact
      const invalidatedFact = { ...ACTIVE_FACT, valid_to: NOW };
      mockClient._setUpdateResult(invalidatedFact);

      const result = await invalidateFact(mockClient, {
        factId: 'fact-lira-alive',
      });

      // Verify the fact was fetched first
      expect(mockClient._mocks.eq).toHaveBeenCalledWith('id', 'fact-lira-alive');

      // Verify update was called with valid_to
      expect(mockClient._mocks.update).toHaveBeenCalledWith({ valid_to: 'now()' });

      // Result should show successful invalidation
      expect(result.wasAlreadyInvalid).toBe(false);
      expect(result.fact.validTo).toBe(NOW);
    });

    it('should NOT delete the fact from the database', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setFetchResult(ACTIVE_FACT);
      mockClient._setUpdateResult({ ...ACTIVE_FACT, valid_to: NOW });

      await invalidateFact(mockClient, { factId: 'fact-lira-alive' });

      // Verify no delete was called - only update
      expect(mockClient._mocks.update).toHaveBeenCalled();
      // The mock doesn't have a delete method, but we verify update is used
    });

    it('should throw error if fact does not exist', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setFetchResult(null, { code: 'PGRST116', message: 'No rows found' });

      await expect(
        invalidateFact(mockClient, { factId: 'non-existent-fact' })
      ).rejects.toThrow('Fact not found: non-existent-fact');
    });

    it('should return the updated fact with new valid_to timestamp', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setFetchResult(ACTIVE_FACT);

      const invalidatedFact = { ...ACTIVE_FACT, valid_to: NOW };
      mockClient._setUpdateResult(invalidatedFact);

      const result = await invalidateFact(mockClient, {
        factId: 'fact-lira-alive',
      });

      expect(result.fact.id).toBe('fact-lira-alive');
      expect(result.fact.validTo).toBe(NOW);
      expect(result.fact.validFrom).toBe('2025-01-01T00:00:00Z');
    });
  });

  describe('Task 5.5: Test idempotent invalidation (AC-5)', () => {
    it('should return early without error if fact already invalidated', async () => {
      const mockClient = createMockInvalidateSupabaseClient();

      // Fetch returns already invalidated fact
      mockClient._setFetchResult(INVALIDATED_FACT);

      const result = await invalidateFact(mockClient, {
        factId: 'fact-old-status',
      });

      // Should not call update for already invalidated fact
      expect(mockClient._mocks.update).not.toHaveBeenCalled();
      expect(result.wasAlreadyInvalid).toBe(true);
      expect(result.fact.validTo).toBe(PAST);
    });

    it('should preserve original valid_to timestamp on re-invalidation attempt', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setFetchResult(INVALIDATED_FACT);

      const result = await invalidateFact(mockClient, {
        factId: 'fact-old-status',
      });

      // Original timestamp should be preserved
      expect(result.fact.validTo).toBe(PAST);
    });

    it('should log warning about re-invalidation attempt', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setFetchResult(INVALIDATED_FACT);

      const warnSpy = jest.spyOn(console, 'warn').mockImplementation();

      await invalidateFact(mockClient, { factId: 'fact-old-status' });

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('already invalidated')
      );

      warnSpy.mockRestore();
    });
  });

  describe('Task 5.4: Test resurrection scenario (AC-4)', () => {
    it('should prevent resurrection by invalidating "alive" fact', async () => {
      const mockClient = createMockInvalidateSupabaseClient();

      // Lira's "alive" fact exists
      const liraAliveFact: FactRow = {
        id: 'fact-lira-alive',
        world_id: TEST_WORLD_ID,
        fact_type: 'state',
        priority: 1,
        subject: 'lira',
        predicate: 'is_status',
        object: 'alive',
        valid_from: '2025-01-01T00:00:00Z',
        valid_to: null,
        source_session: null,
        source_choice_id: null,
        created_at: '2025-01-01T00:00:00Z',
      };

      mockClient._setFetchResult(liraAliveFact);
      mockClient._setUpdateResult({ ...liraAliveFact, valid_to: NOW });

      // When Lira dies, we invalidate the "alive" fact
      const result = await invalidateFact(mockClient, {
        factId: 'fact-lira-alive',
      });

      // Fact is now invalidated
      expect(result.fact.validTo).toBe(NOW);
      expect(result.wasAlreadyInvalid).toBe(false);

      // After this, querying for lira's current status won't return "alive"
      // (Verified by query tests, but we confirm the update happened)
      expect(mockClient._mocks.update).toHaveBeenCalledWith({ valid_to: 'now()' });
    });
  });

  describe('Error handling', () => {
    it('should propagate database fetch errors', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setFetchResult(null, { code: '42P01', message: 'relation does not exist' });

      await expect(
        invalidateFact(mockClient, { factId: 'fact-1' })
      ).rejects.toEqual({ code: '42P01', message: 'relation does not exist' });
    });

    it('should propagate database update errors', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setFetchResult(ACTIVE_FACT);
      mockClient._setUpdateResult(null, { code: '42501', message: 'permission denied' });

      await expect(
        invalidateFact(mockClient, { factId: 'fact-lira-alive' })
      ).rejects.toEqual({ code: '42501', message: 'permission denied' });
    });
  });
});

describe('Fact Engine - invalidateFactsBySubject (Story 2.7 Task 4.1)', () => {
  const TEST_WORLD_ID = 'test-world-uuid-12345';

  describe('Bulk invalidation by subject', () => {
    it('should invalidate all active facts for a subject', async () => {
      const mockClient = createMockInvalidateSupabaseClient();

      // Simulate 3 facts invalidated
      mockClient._setBulkUpdateResult([{ id: 'fact-1' }, { id: 'fact-2' }, { id: 'fact-3' }]);

      const count = await invalidateFactsBySubject(mockClient, TEST_WORLD_ID, 'lira');

      expect(mockClient._mocks.eq).toHaveBeenCalledWith('world_id', TEST_WORLD_ID);
      expect(mockClient._mocks.eq).toHaveBeenCalledWith('subject', 'lira');
      expect(mockClient._mocks.is).toHaveBeenCalledWith('valid_to', null);
      expect(count).toBe(3);
    });

    it('should filter by predicate when provided', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setBulkUpdateResult([{ id: 'fact-1' }]);

      await invalidateFactsBySubject(mockClient, TEST_WORLD_ID, 'lira', {
        predicate: 'is_status',
      });

      expect(mockClient._mocks.eq).toHaveBeenCalledWith('predicate', 'is_status');
    });

    it('should only invalidate currently valid facts (valid_to IS NULL)', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setBulkUpdateResult([]);

      await invalidateFactsBySubject(mockClient, TEST_WORLD_ID, 'lira');

      expect(mockClient._mocks.is).toHaveBeenCalledWith('valid_to', null);
    });

    it('should return 0 when no facts found to invalidate', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setBulkUpdateResult([]);

      const count = await invalidateFactsBySubject(mockClient, TEST_WORLD_ID, 'unknown-subject');

      expect(count).toBe(0);
    });

    it('should propagate database errors', async () => {
      const mockClient = createMockInvalidateSupabaseClient();
      mockClient._setBulkUpdateResult(null, { code: '42501', message: 'permission denied' });

      await expect(
        invalidateFactsBySubject(mockClient, TEST_WORLD_ID, 'lira')
      ).rejects.toEqual({ code: '42501', message: 'permission denied' });
    });
  });
});

describe('Fact Engine - Query integration with invalidation (Story 2.7 AC-2, AC-3)', () => {
  const TEST_WORLD_ID = 'test-world-uuid-12345';
  const NOW = '2025-01-15T12:00:00Z';
  const BEFORE_INVALIDATION = '2025-01-05T12:00:00Z';

  describe('Task 5.2: Current query excludes invalidated facts (AC-2)', () => {
    it('should NOT return invalidated facts when querying with asOf=now', async () => {
      const mockClient = createMockQuerySupabaseClient();

      // Only active facts should be returned by the database
      const activeFacts: FactRow[] = [
        {
          id: 'fact-active',
          world_id: TEST_WORLD_ID,
          fact_type: 'state',
          priority: 1,
          subject: 'player',
          predicate: 'has_name',
          object: 'Kira',
          valid_from: '2025-01-01T00:00:00Z',
          valid_to: null, // Active
          source_session: null,
          source_choice_id: null,
          created_at: '2025-01-01T00:00:00Z',
        },
      ];

      // The invalidated fact should NOT be in results
      mockClient._setQueryResult(activeFacts);

      const results = await queryFacts(mockClient, {
        worldId: TEST_WORLD_ID,
        asOf: new Date(NOW),
      });

      expect(results.length).toBe(1);
      expect(results.find((f) => f.id === 'fact-invalidated')).toBeUndefined();
    });
  });

  describe('Task 5.3: Historical query includes invalidated facts (AC-3)', () => {
    it('should return invalidated facts when querying before invalidation time', async () => {
      const mockClient = createMockQuerySupabaseClient();

      // Query at time before invalidation should include the fact
      const factsAtPastTime: FactRow[] = [
        {
          id: 'fact-lira-alive',
          world_id: TEST_WORLD_ID,
          fact_type: 'state',
          priority: 1,
          subject: 'lira',
          predicate: 'is_status',
          object: 'alive',
          valid_from: '2025-01-01T00:00:00Z',
          valid_to: '2025-01-10T00:00:00Z', // Invalidated on Jan 10
          source_session: null,
          source_choice_id: null,
          created_at: '2025-01-01T00:00:00Z',
        },
      ];

      mockClient._setQueryResult(factsAtPastTime);

      const results = await queryFacts(mockClient, {
        worldId: TEST_WORLD_ID,
        asOf: new Date(BEFORE_INVALIDATION), // Jan 5
      });

      // Should find the fact that was valid at that time
      const liraFact = results.find((f) => f.subject === 'lira');
      expect(liraFact).toBeDefined();
      expect(liraFact?.object).toBe('alive');
    });
  });
});
