import * as StellarSdk from '@stellar/stellar-sdk';

const RPC_URL = 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';
const CONTRACT_ID = 'CCB2YSAJNY2DW7AU37B4T4WG4ZPECS6H6RFRE4YYMSKLE2IS2UDI4MCN';

const server = new StellarSdk.rpc.Server(RPC_URL);

async function main() {
  const keypair = StellarSdk.Keypair.random();
  const pub = keypair.publicKey();
  console.log('Funding test account:', pub);
  await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(pub)}`);

  const account = await server.getAccount(pub);
  const contract = new StellarSdk.Contract(CONTRACT_ID);

  console.log('Testing initialize...');
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: '100000',
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call('initialize', new StellarSdk.Address(pub).toScVal()))
    .setTimeout(300)
    .build();

  const sim = await server.simulateTransaction(tx);
  console.log('Initialize Simulation Result:', sim);
}

main().catch(console.error);
