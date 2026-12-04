export interface Workspace {
    id: string;
    name: string;
}

export interface CodeBlockProps {
    filename: string;
    code: string;
}
export interface TableProps {
    head: string[];
    rows: string[][];
}

export interface NoteProps {
    icon: string;
    className: string;
    children: React.ReactNode;
}
