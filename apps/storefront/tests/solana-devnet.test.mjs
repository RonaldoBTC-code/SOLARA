import test from 'node:test'
import assert from 'node:assert/strict'
import { Keypair, PublicKey } from '@solana/web3.js'
import bs58 from 'bs58'
import { buildDevnetTransfer, isDevnetReceipt } from '../src/lib/solana-devnet.ts'

test('checkout builds one direct 1 USDC Devnet transfer to the fixed demo recipient', () => {
  const payer = Keypair.generate().publicKey
  const reference = Keypair.generate().publicKey
  const transaction = buildDevnetTransfer(payer, reference, PublicKey.default.toBase58())
  assert.ok(transaction.feePayer.equals(payer))
  assert.equal(transaction.instructions.length, 1)
  const [transfer] = transaction.instructions
  assert.equal(transfer.programId.toBase58(), 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA')
  assert.equal(transfer.keys[1].pubkey.toBase58(), '4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')
  const [recipientTokenAccount] = PublicKey.findProgramAddressSync([
    new PublicKey('Wdip4qTLHXX7rLQxx31HnmLf55GJzMNXyCJB8ko7ZoJ').toBytes(),
    transfer.programId.toBytes(), transfer.keys[1].pubkey.toBytes(),
  ], new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'))
  assert.ok(transfer.keys[2].pubkey.equals(recipientTokenAccount))
  assert.deepEqual(transfer.keys[4], { pubkey: reference, isSigner: false, isWritable: false })
  assert.deepEqual([...transfer.data], [12, 64, 66, 15, 0, 0, 0, 0, 0, 6])
})

test('restores only well-formed Devnet receipts', () => {
  const receipt = {
    signature: bs58.encode(new Uint8Array(64)),
    payer: Keypair.generate().publicKey.toBase58(),
    reference: Keypair.generate().publicKey.toBase58(),
    lastValidBlockHeight: 10,
  }
  assert.equal(isDevnetReceipt(receipt), true)
  assert.equal(isDevnetReceipt({ ...receipt, signature: 'invalid' }), false)
  assert.equal(isDevnetReceipt({ ...receipt, payer: 'invalid' }), false)
  assert.equal(isDevnetReceipt({ ...receipt, lastValidBlockHeight: -1 }), false)
})
