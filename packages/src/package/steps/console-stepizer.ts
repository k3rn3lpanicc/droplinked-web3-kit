import { Stepizer } from './base-stepizer';

export class ConsoleStepizer extends Stepizer {
  constructor() {
    super('Console');
  }

  async changeStep(description: string): Promise<void> {
    console.log(`Waiting: ${description}`);
  }

  async error(error: string, description: string): Promise<void> {
    console.error(`Error: ${error}. details: ${description}`);
  }

  async success(description: string): Promise<void> {
    console.log(`Success: ${description}`);
  }
}
