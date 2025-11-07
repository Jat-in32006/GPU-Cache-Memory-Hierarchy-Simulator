CXX ?= g++
CXXFLAGS ?= -std=c++11 -O2 -Wall -Wextra -I./src
LDFLAGS ?=

SRC := \
  src/main.cpp \
  src/cache_layer.cpp \
  src/policies.cpp \
  src/queue.cpp \
  src/deque.cpp \
  src/hash_table.cpp \
  src/priority_queue.cpp \
  src/gpu_memory_system.cpp \
  src/utils.cpp

OBJ := $(SRC:.cpp=.o)
BIN := build/gpu_cache_sim

all: $(BIN)

$(BIN): $(OBJ)
	@mkdir -p build
	$(CXX) $(CXXFLAGS) -o $@ $(OBJ) $(LDFLAGS)

clean:
	rm -f $(OBJ) $(BIN) $(BIN).exe

.PHONY: all clean



