import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedTreasureBox = await deploy("TreasureBox", {
    from: deployer,
    log: true,
  });

  console.log(`TreasureBox contract deployed at: `, deployedTreasureBox.address);
};
export default func;
func.id = "deploy_treasureBox"; // id required to prevent reexecution
func.tags = ["TreasureBox"];

