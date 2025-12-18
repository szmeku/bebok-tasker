import { TaskBlock } from './types';

export class TaskParser {
  /**
   * Parse task blocks from text
   * A task is: - [ ] or - [x] (optionally * [ ] if enabled)
   * Subtasks are indented lines following a task
   */
  static parseTasks(text: string, acceptAsterisk: boolean = false): TaskBlock[] {
    const lines = text.split('\n');
    const tasks: TaskBlock[] = [];
    let currentTaskStart: number | null = null;
    let currentIndent: number | null = null;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();

      // Check if this is a task line
      const isTask = this.isTaskLine(trimmed, acceptAsterisk);
      
      if (isTask) {
        // If we were tracking a previous task, save it
        if (currentTaskStart !== null) {
          tasks.push({
            startLine: currentTaskStart,
            endLine: i - 1,
            text: lines.slice(currentTaskStart, i).join('\n'),
          });
        }

        // Start tracking new task
        currentTaskStart = i;
        currentIndent = line.search(/\S/); // Find first non-whitespace
      } else if (currentTaskStart !== null) {
        // Check if this is a subtask (indented more than parent)
        const lineIndent = line.search(/\S/);
        
        if (lineIndent === -1) {
          // Empty line - include it in the task block
          continue;
        } else if (lineIndent > currentIndent!) {
          // Indented line - part of current task
          continue;
        } else {
          // Non-indented non-task line - end current task
          tasks.push({
            startLine: currentTaskStart,
            endLine: i - 1,
            text: lines.slice(currentTaskStart, i).join('\n'),
          });
          currentTaskStart = null;
          currentIndent = null;
        }
      }
    }

    // Handle last task if still tracking
    if (currentTaskStart !== null) {
      tasks.push({
        startLine: currentTaskStart,
        endLine: lines.length - 1,
        text: lines.slice(currentTaskStart).join('\n'),
      });
    }

    return tasks;
  }

  /**
   * Check if a line is a task checkbox
   */
  private static isTaskLine(line: string, acceptAsterisk: boolean): boolean {
    const dashPattern = /^-\s+\[[xX\s]\]\s+.+/;
    const asteriskPattern = /^\*\s+\[[xX\s]\]\s+.+/;
    
    if (dashPattern.test(line)) {
      return true;
    }
    
    if (acceptAsterisk && asteriskPattern.test(line)) {
      return true;
    }
    
    return false;
  }

  /**
   * Extract tasks from a specific frame
   */
  static extractFrameTasks(
    text: string,
    frameStartLine: number,
    frameEndLine: number,
    acceptAsterisk: boolean = false
  ): TaskBlock[] {
    const lines = text.split('\n');
    const frameText = lines.slice(frameStartLine, frameEndLine + 1).join('\n');
    const tasks = this.parseTasks(frameText, acceptAsterisk);
    
    // Adjust line numbers to be absolute
    return tasks.map(task => ({
      ...task,
      startLine: task.startLine + frameStartLine,
      endLine: task.endLine + frameStartLine,
    }));
  }
}
