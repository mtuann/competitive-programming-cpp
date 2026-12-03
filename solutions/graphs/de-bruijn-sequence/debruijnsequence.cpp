// Problem: De Bruijn Sequence
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1692
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/de-bruijn-sequence/debruijnsequence/
// Topic: de Bruijn sequence (Eulerian cycle in the graph of (n-1)-bit states)
// Idea: every n-bit string is an edge from its first n - 1 bits to its last n - 1 bits; every state has in = out = 2,
// so an Eulerian cycle exists. Its 2^n edge labels, after the n - 1 bits of the start state, contain every n-bit
// string exactly once, in 2^n + n - 1 bits (the minimum: 2^n different windows need 2^n starting positions).
// Complexity: O(2^n) time and memory, n <= 15.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

string build_binary_de_bruijn(int n) {
    if (n == 1) return "01";
    int states = 1 << (n - 1), mask = states - 1;
    vector<int> next_bit(states, 0);   // next unused out-edge of each state: bit 0, then bit 1
    vector<int> node_stack = {0};      // Hierholzer's stack of states, starting at 00...0
    vector<int> in_bit_stack = {-1};   // the bit of the edge used to reach each stack entry
    vector<int> cycle_bits;            // edge labels in reverse order of the cycle
    while (!node_stack.empty()) {
        int u = node_stack.back();
        if (next_bit[u] < 2) {
            int bit = next_bit[u]++;
            int v = ((u << 1) & mask) | bit;
            node_stack.push_back(v);
            in_bit_stack.push_back(bit);
        } else {
            int bit = in_bit_stack.back();
            node_stack.pop_back();
            in_bit_stack.pop_back();
            if (bit != -1) cycle_bits.push_back(bit);
        }
    }
    reverse(cycle_bits.begin(), cycle_bits.end());
    string seq(n - 1, '0');  // the start state 00...0
    for (int bit : cycle_bits) seq.push_back(char('0' + bit));
    return seq;
}

int main() {
    int n;
    cin >> n;
    cout << build_binary_de_bruijn(n) << '\n';
    return 0;
}
