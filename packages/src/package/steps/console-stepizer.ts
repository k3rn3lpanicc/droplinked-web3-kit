import { Stepizer } from './base-stepizer';

export class ConsoleStepizer extends Stepizer {
	constructor() {
		super('Console');
	}

	async changeStep(description: string): Promise<void> {
		console.log(description);
	}

	async error(error: string, description: string): Promise<void> {
		console.error(error, description);
	}
}
