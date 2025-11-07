# Backend C++ Simulator

This directory contains the C++ source code for the GPU cache simulator.

## Building

To build the simulator, you will need a C++ compiler that supports C++17 and Make. Once you have the necessary tools, you can build the executable by running the following command in the `backend-c` directory:

```bash
make
```

This will create the `gpu_cache_sim.exe` executable in the `build` directory.

## Running

The simulator can be run from the command line with the following arguments:

```bash
./build/gpu_cache_sim.exe <trace_file> --policy <policy> --l1_sets <l1_sets> --l1_assoc <l1_assoc> --l2_sets <l2_sets> --l2_assoc <l2_assoc> --block <block_size> --json <output_file>
```

For more information on the available options, please refer to the main `README.md` file in the root of the project.



