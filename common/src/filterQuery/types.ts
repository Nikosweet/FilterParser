export interface ComparisonNode {
    type: 'comparison';
    field: string[];
    operator: '=' | '!=' | '>=' | '<=' | '>' | '<';
    value: string | number;
}

export interface AndNode {
    type: 'and';
    left: FilterNode;
    right: FilterNode;
}

export interface OrNode {
    type: 'or';
    left: FilterNode;
    right: FilterNode;
}

export type FilterNode = ComparisonNode | AndNode | OrNode;

export interface ParseSuccess {
    success: true;
    ast: FilterNode | null;
}

export interface ParseError {
    success: false;
    error: string;
}

export type ParseResult = ParseSuccess | ParseError;
