export interface Task {
  title: string;
  assignee?: string;
  dueDate?: string;
}

export interface AnalyzeResult {
  summary: string;
  tasks: Task[];
}
