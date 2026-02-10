export abstract class Stepizer {
  name: string;
  constructor(name: string) {
    this.name = name;
  }

  // This function is called when we want to change the current step
  abstract changeStep(description: string): Promise<void>;

  abstract error(error: string, description: string): Promise<void>;

  abstract success(description: string): Promise<void>;
}
