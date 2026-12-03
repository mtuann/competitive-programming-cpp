// Template: binary de Bruijn sequence of order n (Hierholzer on the de Bruijn graph of (n-1)-bit states)
// Signal: "a shortest bit string that contains every n-bit string", "every window of length n exactly once",
//         "a lock that checks the last n digits typed".
// Assumes: 1 <= n <= 22 (about 60 MB at n = 22). States are (n-1)-bit masks 0 .. 2^(n-1) - 1, the newest bit is bit 0;
//          the edge "append bit b" goes from state u to ((u << 1) & mask) | b. The answer is a std::string, 0-based.
// Exposes: string build_binary_de_bruijn(int n): a linear string of length 2^n + n - 1 in which each of the 2^n
//          bit strings of length n occurs exactly once (it starts with n - 1 zeros).
// Complexity: O(2^n) time, O(2^n) memory (2^(n-1) states, 2^n edges, stack of at most 2^n + 1 entries).
// Main trap: the Eulerian cycle is cyclic; the linear answer needs the n - 1 bits of the start state in front.
//            n = 1 has a single (empty) state with two loops: handled separately.
// Demo input: n. Demo output: the sequence.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/de-bruijn-sequence/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/de-bruijn-sequence/debruijnsequence/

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
    if (!(cin >> n)) return 0;
    cout << build_binary_de_bruijn(n) << '\n';
    return 0;
}
