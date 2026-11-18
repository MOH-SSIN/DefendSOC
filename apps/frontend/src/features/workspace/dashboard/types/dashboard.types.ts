export interface typesOfalerts {
    name: string;
    count: number;
    color: string;
}

export interface stats {
    total: number;
    awaiting: number;
    fp: number;
    inv: number;
    res: number;
    types: typesOfalerts[];
}

export interface StatCardProps {
    label: string;
    value: number;
    hint: string;
    icon: string;
    color: string;
}

export interface AlertsByTypeCardProps {
    types: typesOfalerts[];
    total: number;
}

export interface DonutChartProps {
    types: typesOfalerts[];
    total: number;
}

export interface TriageCardProps {
    stats: stats;
}

export interface IconProps {
    name: string;
    className?: string;
}
