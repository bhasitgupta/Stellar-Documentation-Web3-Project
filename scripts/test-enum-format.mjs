import * as StellarSdk from '@stellar/stellar-sdk';

const RPC_URL = 'https://soroban-testnet.stellar.org';
const CONTRACT_ID = 'CBATE7IWHHRLAORUEEYZ2B2PWAXWWO3GQ6OPWAMFEA7VQESCN57GBUFE';
const server = new StellarSdk.rpc.Server(RPC_URL);

async function main() {
  const dummy = 'GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF';
  const account = await server.getAccount(dummy);
  const contract = new StellarSdk.Contract(CONTRACT_ID);

  console.log(`Testing query on AI Trust Passport contract ${CONTRACT_ID}...`);
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: '100',
    networkPassphrase: 'Test SDF Network ; September 2015',
  })
    .addOperation(contract.call('get_total_passports'))
    .setTimeout(30)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (StellarSdk.rpc.Api.isSimulationSuccess(sim)) {
    console.log('✅ Active Contract Verified! Total On-Chain Passports:', StellarSdk.scValToNative(sim.result.retval));
  } else {
    console.log('❌ Simulation error:', sim.error);
  }
}

main().catch(console.error);
