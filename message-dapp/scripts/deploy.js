async function main() {
  const Message = await ethers.getContractFactory("Message");
  const message = await Message.deploy();

  await message.waitForDeployment();

  console.log("Message deployed to:", message.address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});