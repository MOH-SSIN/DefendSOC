export interface PropsTypes
{
    stats?: stats;
    Types?: typesOfalerts;
    total?: number;
}
export interface stats {
    total: number;
    awaiting: number;
    fp: number;
    inv: number;
    res: number;
    types: typesOfalerts[];
}

export interface typesOfalerts {
    name: string;
    count: number;
    color: string;
}