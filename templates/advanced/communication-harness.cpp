// Template: communication-task harness (a two-process local grader, a bit channel, base-b digit packing)
// Signal: "your program is run twice" or encode()/decode() that share nothing but a message; the score is its length.
// Assumes: values and cities 0-based as the IOI interface gives them; POSIX fork/pipe (Linux, macOS, WSL); fields
//          are written most significant bit first; put(x, w) needs 0 <= x < 2^w; put_digits needs every digit in
//          [0, base) and base^group <= 2^width.
// Exposes: BitWriter out; out.put(x, w); BitReader in(bits); in.get(w);
//          vector<int> bits = run_isolated([&](BitWriter &out) { ... });  // child encodes, parent gets the bits
//          put_digits(out, digits, base, group, width); get_digits(in, count, base, group, width);
// Complexity: O(1) per bit written or read; a group of g digits costs O(g).
// Main trap: on the judge a global written by encode() is NOT there when decode() runs. Calling encode() and then
//            decode() in one process hides that bug; run_isolated() forks and hands the parent only the bits sent.
// Demo input: none. Demo output: four values in 0..999 sent 10 bits each, their last digits packed 3 per 10 bits, and
//             the bit count (60).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/advanced/communication-tasks/

#include <cstdio>
#include <cstdlib>
#include <functional>
#include <iostream>
#include <string>
#include <sys/wait.h>
#include <unistd.h>
#include <vector>

using namespace std;

struct BitWriter {
    vector<int> bits;
    void put(long long x, int width) {  // x in [0, 2^width), most significant bit first
        for (int i = width - 1; i >= 0; --i) bits.push_back((int)(x >> i & 1));
    }
};

struct BitReader {
    const vector<int> &bits;
    size_t pos = 0;
    explicit BitReader(const vector<int> &b) : bits(b) {}
    long long get(int width) {
        long long x = 0;
        for (int i = 0; i < width; ++i) {
            if (pos == bits.size()) { cerr << "decoder read past the end of the message\n"; exit(1); }
            x = x * 2 + bits[pos++];
        }
        return x;
    }
};

// Digits in [0, base), `group` per block; a block is one number < base^group, written with `width` bits.
// The last block is padded with zeros. Bits used: width * ceil(count / group).
void put_digits(BitWriter &out, const vector<int> &d, int base, int group, int width) {
    for (size_t i = 0; i < d.size(); i += group) {
        long long x = 0;
        for (int j = 0; j < group; ++j) x = x * base + (i + j < d.size() ? d[i + j] : 0);
        out.put(x, width);
    }
}

vector<int> get_digits(BitReader &in, int count, int base, int group, int width) {
    vector<int> d(count);
    for (int i = 0; i < count; i += group) {
        long long x = in.get(width);
        for (int j = group - 1; j >= 0; --j, x /= base)  // the last digit of the block is the lowest
            if (i + j < count) d[i + j] = (int)(x % base);
    }
    return d;
}

// Run encoder(out) in a child process and return the bits it wrote. The parent never runs the encoder, so
// any global the encoder sets stays unset on the decoder's side, as on the judge.
vector<int> run_isolated(const function<void(BitWriter &)> &encoder) {
    fflush(stdout);
    cout.flush();  // a buffer copied into the child would be printed twice
    int fd[2];
    if (pipe(fd) != 0) { perror("pipe"); exit(1); }
    pid_t pid = fork();
    if (pid < 0) { perror("fork"); exit(1); }
    if (pid == 0) {  // child: the encoder's process
        close(fd[0]);
        BitWriter out;
        encoder(out);
        string s;
        for (int b : out.bits) s += char('0' + b);
        for (size_t done = 0; done < s.size();) {
            ssize_t k = write(fd[1], s.data() + done, s.size() - done);
            if (k <= 0) _exit(1);
            done += (size_t)k;
        }
        close(fd[1]);
        _exit(0);  // skip atexit handlers and stream flushes of the parent's copy
    }
    close(fd[1]);  // parent: read until the child closes its end, then check how it ended
    vector<int> bits;
    char buf[1 << 16];
    for (ssize_t k; (k = read(fd[0], buf, sizeof buf)) > 0;)
        for (ssize_t i = 0; i < k; ++i) bits.push_back(buf[i] - '0');
    close(fd[0]);
    int status = 0;
    waitpid(pid, &status, 0);
    if (!WIFEXITED(status) || WEXITSTATUS(status) != 0) { cerr << "encoder crashed\n"; exit(1); }
    return bits;
}

int main() {
    vector<int> values = {0, 7, 512, 999};
    vector<int> bits = run_isolated([&](BitWriter &out) {
        for (int v : values) out.put(v, 10);                  // 4 x 10 bits
        vector<int> last;
        for (int v : values) last.push_back(v % 10);
        put_digits(out, last, 10, 3, 10);                    // 3 decimal digits per 10 bits (1000 <= 1024)
    });
    BitReader in(bits);
    for (size_t i = 0; i < values.size(); ++i) cout << in.get(10) << ' ';
    vector<int> last = get_digits(in, (int)values.size(), 10, 3, 10);
    for (int d : last) cout << d << ' ';
    cout << "\nbits: " << bits.size() << '\n';  // 40 + 2 * 10 = 60
    return 0;
}
