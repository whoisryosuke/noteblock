import type { LexicalNode } from "lexical";

type LexicalConstructor<T> = new (...args: any[]) => T & LexicalNode;

interface BlockIdExtension {
  __blockId: string; // Ensure this matches the class property exactly
  getBlockId(): string;
}

export function withBlockId<TBase extends LexicalConstructor<any>>(
  Base: TBase,
) {
  return class extends (Base as any) {
    __blockId: string;

    constructor(...args: any[]) {
      super(...args);

      const firstArg = args[0];
      // 2. Now TS sees that __blockId is being assigned in the constructor
      this.__blockId =
        firstArg && typeof firstArg === "object" && "blockId" in firstArg
          ? (firstArg as any).blockId
          : crypto.randomUUID();
    }

    exportJSON() {
      const json = super.exportJSON();
      // Ensure we use the correct casing here too
      return { ...json, blockId: this.__blockId };
    }

    getBlockId() {
      return this.__blockId;
    }
  } as unknown as TBase &
    BlockIdExtension & {
      // 3. Simplified the return type mapping
      exportJSON(): ReturnType<InstanceType<TBase>["exportJSON"]> & {
        blockId: string;
      };
    };
}
