// Problem: Saveit (IOI 2010, day 2)
// Judge: oj.uz
// Source URL: https://oj.uz/problem/view/IOI10_saveit
// Statement: https://ioinformatics.org/files/ioi2010problem8.pdf
// Topic: communication tasks: a bit budget, a parent array, sending differences, base-3 packing
// Page: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/communication-tasks/
// Idea: encode() sees the graph; decode() must output the hop distance from each hub 0..H-1 to every city,
// reading only the bits encode() sent (at most 70 000 for full score). Send the BFS tree from city 0 as a
// parent array (10 bits per city); hub 0's distances are the depths in that tree, and d(h, 0) = depth[h].
// For every other hub h and every city v != 0, d(h, v) - d(h, parent[v]) is -1, 0 or +1 (they are
// neighbors), so send it as a base-3 digit, five digits per 8 bits (3^5 = 243 <= 256).
// Bits: 10 (N - 1) + 8 (H - 1) ceil((N - 1) / 5) <= 9990 + 35 * 1600 = 65 990.
//
// Three parts: encoder.cpp, decoder.cpp (submit each with grader.h, its own .h, <vector>, using namespace std, without
// the "provided by the grader" lines) and a local grader: it forks the encoder, so the decoder sees only the bits.
// Local input: "N P H", then P lines "A B" (cities 0..N-1, hubs 0..H-1). Output: H lines, line h holds the
// N distances from hub h, as passed to hops(). The official grader's files also list the expected distances;
// here they are the brute force's output (saveit.tests/1 and 2 are the official grader.in.1 and grader.in.3).
// The official sample grader calls encode() and then decode() in ONE process, so it cannot catch a decoder
// that reads the encoder's globals; this grader can.

#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <string>
#include <sys/wait.h>
#include <unistd.h>
#include <vector>

using namespace std;

// ============================== encoder.cpp ==============================
namespace Encoder {
void encode_bit(int bit);  // provided by the grader

static void send(int x, int width) {
    for (int i = width - 1; i >= 0; --i) encode_bit(x >> i & 1);
}

static vector<int> bfs(int n, const vector<vector<int>> &adj, int src, vector<int> *parent) {
    vector<int> d(n, -1), q = {src};
    d[src] = 0;
    for (size_t i = 0; i < q.size(); ++i)
        for (int v : adj[q[i]])
            if (d[v] < 0) {
                d[v] = d[q[i]] + 1;
                if (parent) (*parent)[v] = q[i];
                q.push_back(v);
            }
    return d;
}

void encode(int N, int H, int P, int A[], int B[]) {
    vector<vector<int>> adj(N);
    for (int i = 0; i < P; ++i) adj[A[i]].push_back(B[i]), adj[B[i]].push_back(A[i]);
    vector<int> parent(N, -1);
    bfs(N, adj, 0, &parent);
    for (int v = 1; v < N; ++v) send(parent[v], 10);  // N <= 1000 < 2^10
    for (int h = 1; h < H; ++h) {
        vector<int> d = bfs(N, adj, h, nullptr);
        vector<int> trit;
        for (int v = 1; v < N; ++v) trit.push_back(d[v] - d[parent[v]] + 1);  // -1, 0, +1 -> 0, 1, 2
        for (size_t i = 0; i < trit.size(); i += 5) {
            int x = 0;
            for (size_t j = i; j < i + 5; ++j) x = x * 3 + (j < trit.size() ? trit[j] : 0);
            send(x, 8);  // x < 3^5 = 243 <= 2^8
        }
    }
}
}  // namespace Encoder

// ============================== decoder.cpp ==============================
namespace Decoder {
int decode_bit();                  // provided by the grader
void hops(int h, int c, int d);    // provided by the grader

static int receive(int width) {
    int x = 0;
    for (int i = 0; i < width; ++i) x = x * 2 + decode_bit();
    return x;
}

void decode(int N, int H) {
    vector<int> parent(N, -1);
    vector<vector<int>> child(N);
    for (int v = 1; v < N; ++v) parent[v] = receive(10), child[parent[v]].push_back(v);
    vector<int> order = {0}, depth(N, 0);  // tree order from the root: every parent before its children
    for (size_t i = 0; i < order.size(); ++i)
        for (int c : child[order[i]]) depth[c] = depth[order[i]] + 1, order.push_back(c);
    for (int c = 0; c < N; ++c) hops(0, c, depth[c]);
    for (int h = 1; h < H; ++h) {
        vector<int> trit(N - 1);
        for (int i = 0; i < N - 1; i += 5) {
            int x = receive(8);
            for (int j = i + 4; j >= i; --j, x /= 3)
                if (j < N - 1) trit[j] = x % 3;
        }
        vector<int> d(N);
        d[0] = depth[h];  // d(h, 0) = d(0, h): hub 0's row is already known
        for (int v : order)
            if (v != 0) d[v] = d[parent[v]] + trit[v - 1] - 1;
        for (int c = 0; c < N; ++c) hops(h, c, d[c]);
    }
}
}  // namespace Decoder

// ============================== local grader ==============================
namespace Grader {
const long long BUDGET = 70000;  // subtask 4 (full score)
string sent;                     // filled in the child process only
vector<int> bits;                // what the parent received
size_t pos = 0;
int N, H;
vector<vector<int>> answer;
vector<vector<bool>> called;

[[noreturn]] void fail(const string &why) {
    cerr << "grader: " << why << '\n';
    exit(1);
}
}  // namespace Grader

void Encoder::encode_bit(int bit) {
    if (bit != 0 && bit != 1) Grader::fail("encode_bit got a value other than 0 or 1");
    Grader::sent += char('0' + bit);
}
int Decoder::decode_bit() {
    if (Grader::pos == Grader::bits.size()) Grader::fail("decode_bit called more often than encode_bit");
    return Grader::bits[Grader::pos++];
}
void Decoder::hops(int h, int c, int d) {
    using namespace Grader;
    if (h < 0 || h >= H || c < 0 || c >= N) fail("hops() with a hub or city out of range");
    if (called[h][c]) fail("hops() called twice for the same hub and city");
    called[h][c] = true, answer[h][c] = d;
}

int main() {
    using namespace Grader;
    int P;
    if (!(cin >> N >> P >> H)) return 0;
    vector<int> A(P), B(P);
    for (int i = 0; i < P; ++i) cin >> A[i] >> B[i];

    cout.flush();
    int fd[2];
    if (pipe(fd) != 0) fail("pipe failed");
    pid_t pid = fork();
    if (pid < 0) fail("fork failed");
    if (pid == 0) {  // the encoder's process: it alone sees the graph
        close(fd[0]);
        Encoder::encode(N, H, P, A.data(), B.data());
        for (size_t done = 0; done < sent.size();) {
            ssize_t k = write(fd[1], sent.data() + done, sent.size() - done);
            if (k <= 0) _exit(1);
            done += (size_t)k;
        }
        close(fd[1]);
        _exit(0);
    }
    close(fd[1]);  // the decoder's process: only the bits come through the pipe
    char buf[1 << 16];
    for (ssize_t k; (k = read(fd[0], buf, sizeof buf)) > 0;)
        for (ssize_t i = 0; i < k; ++i) bits.push_back(buf[i] - '0');
    close(fd[0]);
    int status = 0;
    waitpid(pid, &status, 0);
    if (!WIFEXITED(status) || WEXITSTATUS(status) != 0) fail("encode() crashed");
    if ((long long)bits.size() > BUDGET) fail("used " + to_string(bits.size()) + " bits, more than " + to_string(BUDGET));

    answer.assign(H, vector<int>(N, 0));
    called.assign(H, vector<bool>(N, false));
    Decoder::decode(N, H);
    for (int h = 0; h < H; ++h)
        for (int c = 0; c < N; ++c)
            if (!called[h][c]) fail("hops() never called for hub " + to_string(h) + ", city " + to_string(c));
    for (int h = 0; h < H; ++h)
        for (int c = 0; c < N; ++c) cout << answer[h][c] << (c + 1 < N ? ' ' : '\n');
    cerr << "bits used: " << bits.size() << " of " << BUDGET << '\n';
}
