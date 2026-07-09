export class PublicKey {
  constructor(private readonly value: string) {}

  toBase58() {
    return this.value;
  }
}

export class Connection {
  constructor(
    readonly endpoint: string,
    readonly commitment?: string,
  ) {}

  async getSignaturesForAddress() {
    return [];
  }

  async getTransaction() {
    return null;
  }
}
